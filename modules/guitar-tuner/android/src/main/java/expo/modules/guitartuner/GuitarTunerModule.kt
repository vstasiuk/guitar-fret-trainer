package expo.modules.guitartuner

import android.Manifest
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.Handler
import android.os.Looper
import android.util.Log
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlin.math.sqrt

class GuitarTunerModule : Module() {
  @Volatile private var recorder: AudioRecord? = null
  private var worker: Thread? = null
  private val main = Handler(Looper.getMainLooper())

  override fun definition() = ModuleDefinition {
    Name("GuitarTuner")
    Events("onPitch")
    AsyncFunction("start") {
      stop()
      val context = appContext.reactContext ?: error("No context")
      check(context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED)
      val size = 4096
      val input = openInput()
      val rate = input.sampleRate
      Log.i("GuitarTuner", "Capture started: rate=$rate")

      recorder = input
      worker = Thread {
        val buffer = ShortArray(size)
        var frames = 0
        try {
          while (recorder === input) {
            var count = 0
            while (count < size && recorder === input) {
              val read = input.read(buffer, count, size - count)
              if (read <= 0) {
                if (recorder === input) Log.e("GuitarTuner", "AudioRecord.read returned $read")
                break
              }
              count += read
            }
            if (count != size) break
            val samples = FloatArray(size) { buffer[it] / 32768f }
            val level = signalLevel(samples)
            val pitch = detectPitch(samples, rate)
            if (++frames % 10 == 1) Log.d("GuitarTuner", "level=$level frequency=$pitch")
            main.post {
              if (recorder === input) sendEvent("onPitch", mapOf("frequency" to pitch, "level" to level))
            }
          }
        } catch (e: Exception) {
          Log.e("GuitarTuner", "Capture failed", e)
        } finally {
          main.post {
            if (recorder === input) {
              stop()
              sendEvent("onPitch", mapOf("frequency" to 0.0, "level" to 0.0, "failed" to true))
            }
          }
        }
      }.also { it.start() }
    }.runOnQueue(expo.modules.kotlin.functions.Queues.MAIN)
    AsyncFunction("stop") { stop() }.runOnQueue(expo.modules.kotlin.functions.Queues.MAIN)
    OnDestroy { stop() }
  }

  private fun openInput(): AudioRecord {
    for (source in listOf(MediaRecorder.AudioSource.MIC, MediaRecorder.AudioSource.DEFAULT)) {
      for (rate in listOf(48000, 44100)) {
        val min = AudioRecord.getMinBufferSize(rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
        if (min <= 0) continue
        var input: AudioRecord? = null
        try {
          val candidate = AudioRecord(source, rate, AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT, maxOf(min, 16384))
          input = candidate
          check(candidate.state == AudioRecord.STATE_INITIALIZED)
          candidate.startRecording()
          check(candidate.recordingState == AudioRecord.RECORDSTATE_RECORDING)
          return candidate
        } catch (e: Exception) {
          Log.w("GuitarTuner", "Capture source=$source rate=$rate failed", e)
          input?.release()
        }
      }
    }
    error("No usable microphone input")
  }

  @Synchronized private fun stop() {
    val input = recorder ?: return
    recorder = null
    try { input.stop() } catch (_: IllegalStateException) {}
    worker?.join()
    worker = null
    input.release()
  }
}

internal fun signalLevel(samples: FloatArray): Double {
  val mean = samples.average()
  return sqrt(samples.sumOf { (it - mean) * (it - mean) } / samples.size)
}

internal fun detectPitch(samples: FloatArray, rate: Int): Double {
  if (signalLevel(samples) < 0.0005) return 0.0
  val minLag = rate / 450
  val maxLag = rate / 55
  val window = samples.size - maxLag
  if (window <= 0) return 0.0
  val curve = DoubleArray(maxLag + 1)
  var sum = 0.0
  for (lag in 1..maxLag) {
    var diff = 0.0
    for (i in 0 until window) {
      val delta = samples[i] - samples[i + lag]
      diff += delta * delta
    }
    sum += diff
    curve[lag] = if (sum > 0) diff * lag / sum else 1.0
  }
  var lag = minLag
  while (lag < maxLag) {
    if (curve[lag] < 0.25) {
      while (lag < maxLag && curve[lag + 1] < curve[lag]) lag++
      if (lag >= maxLag) return 0.0
      val a = curve[lag - 1]; val b = curve[lag]; val c = curve[lag + 1]
      val denom = a - 2 * b + c
      val correction = if (denom != 0.0) 0.5 * (a - c) / denom else 0.0
      return rate / (lag + correction)
    }
    lag++
  }
  return 0.0
}
