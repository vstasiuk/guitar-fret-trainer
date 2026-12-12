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
  @Volatile private var targetHz = 0.0
  private val main = Handler(Looper.getMainLooper())

  override fun definition() = ModuleDefinition {
    Name("GuitarTuner")
    Events("onPitch")
    AsyncFunction("setTarget") { frequency: Double -> targetHz = frequency }
    AsyncFunction("start") { start(practice = false) }.runOnQueue(expo.modules.kotlin.functions.Queues.MAIN)
    AsyncFunction("startPractice") { start(practice = true) }.runOnQueue(expo.modules.kotlin.functions.Queues.MAIN)
    AsyncFunction("stop") { stop() }.runOnQueue(expo.modules.kotlin.functions.Queues.MAIN)
    OnDestroy { stop() }
  }

  private fun start(practice: Boolean) {
    stop()
    val context = appContext.reactContext ?: error("No context")
    check(context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED)
    val size = 8192
    val hop = 2048
    val input = openInput()
    val rate = input.sampleRate
    Log.i("GuitarTuner", "Capture started: rate=$rate")

    recorder = input
    worker = Thread {
      val buffer = ShortArray(size)
      var frames = 0
      var count = 0
      try {
        while (recorder === input) {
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
          val pitch = detectPitch(samples, rate, if (practice) 0.0 else targetHz, if (practice) 750 else 450)
          if (!practice && ++frames % 10 == 1) Log.d("GuitarTuner", "level=$level frequency=$pitch")
          buffer.copyInto(buffer, 0, hop, size)
          count = size - hop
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
  }

  private fun openInput(): AudioRecord {
    for (source in listOf(MediaRecorder.AudioSource.MIC, MediaRecorder.AudioSource.DEFAULT)) {
      for (rate in listOf(48000, 44100)) {
        val min = AudioRecord.getMinBufferSize(rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
        if (min <= 0) continue
        var input: AudioRecord? = null
        try {
          val candidate = AudioRecord(source, rate, AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT, maxOf(min, 32768))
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

internal fun detectPitch(samples: FloatArray, rate: Int, targetHz: Double = 0.0, maxFrequency: Int = 450): Double {
  if (signalLevel(samples) < 0.0005) return 0.0
  if (rate >= 40000 && samples.size >= 8192) return detectPitch(FloatArray(samples.size / 2) { (samples[2 * it] + samples[2 * it + 1]) / 2 }, rate / 2, targetHz, maxFrequency)
  val minLag = rate / maxFrequency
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
  val candidates = (minLag until maxLag).filter {
    curve[it] < 0.25 && curve[it] <= curve[it - 1] && curve[it] < curve[it + 1]
  }
  val first = candidates.firstOrNull() ?: return 0.0
  fun spectralPower(lag: Int): Double {
    val omega = 2 * Math.PI / lag
    var real = 0.0; var imag = 0.0
    for (i in samples.indices) {
      val weight = 0.5 - 0.5 * kotlin.math.cos(2 * Math.PI * i / (samples.size - 1))
      val value = samples[i] * weight
      real += value * kotlin.math.cos(omega * i)
      imag += value * kotlin.math.sin(omega * i)
    }
    return real * real + imag * imag
  }
  val firstPower = spectralPower(first)
  fun hasFundamental(candidate: Int) = spectralPower(candidate) >= firstPower * 0.0036
  var lag = first
  for (candidate in candidates.drop(1)) {
    val ratio = candidate.toDouble() / first
    val harmonic = kotlin.math.round(ratio)
    if (harmonic < 2 || kotlin.math.abs(ratio - harmonic) > 0.06) continue
    if (curve[candidate] + maxOf(0.008, curve[lag] * 0.15) < curve[lag] && hasFundamental(candidate)) lag = candidate
  }
  if (targetHz > 0) {
    val preferred = candidates.filter {
      kotlin.math.abs(1200 * kotlin.math.log2(rate / it.toDouble() / targetHz)) < 250 &&
        curve[it] <= curve[lag] + 0.025 &&
        (it <= lag || (curve[it] + 0.004 < curve[first] && hasFundamental(it)))
    }.minByOrNull { kotlin.math.abs(kotlin.math.log2(rate / it.toDouble() / targetHz)) }
    if (preferred != null) lag = preferred
  }
  val a = curve[lag - 1]; val b = curve[lag]; val c = curve[lag + 1]
  val denom = a - 2 * b + c
  val correction = if (denom != 0.0) 0.5 * (a - c) / denom else 0.0
  return rate / (lag + correction)
}
