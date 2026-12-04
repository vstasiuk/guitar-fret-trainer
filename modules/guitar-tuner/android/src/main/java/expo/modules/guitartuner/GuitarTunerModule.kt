package expo.modules.guitartuner

import android.Manifest
import android.content.pm.PackageManager
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlin.math.sqrt

class GuitarTunerModule : Module() {
  @Volatile private var recorder: AudioRecord? = null
  private var worker: Thread? = null

  override fun definition() = ModuleDefinition {
    Name("GuitarTuner")
    Events("onPitch")
    AsyncFunction("start") {
      stop()
      val context = appContext.reactContext ?: error("No context")
      check(context.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED)
      val rate = 44100
      val size = 4096
      val min = AudioRecord.getMinBufferSize(rate, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT)
      check(min > 0)
      val input = AudioRecord(MediaRecorder.AudioSource.DEFAULT, rate, AudioFormat.CHANNEL_IN_MONO,
        AudioFormat.ENCODING_PCM_16BIT, maxOf(min, size * 4))
      try {
        check(input.state == AudioRecord.STATE_INITIALIZED)
        input.startRecording()
        check(input.recordingState == AudioRecord.RECORDSTATE_RECORDING)
      } catch (e: Exception) {
        input.release()
        throw e
      }
      recorder = input
      worker = Thread {
        val buffer = ShortArray(size)
        try {
          while (recorder === input) {
            var count = 0
            while (count < size && recorder === input) {
              val read = input.read(buffer, count, size - count)
              if (read <= 0) break
              count += read
            }
            if (count != size) break
            val pitch = detectPitch(FloatArray(size) { buffer[it] / 32768f }, rate)
            if (recorder === input) sendEvent("onPitch", mapOf("frequency" to pitch))
          }
        } finally {
          if (recorder === input) sendEvent("onPitch", mapOf("frequency" to 0.0))
        }
      }.also { it.start() }
    }
    AsyncFunction("stop") { stop() }
    OnDestroy { stop() }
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

internal fun detectPitch(samples: FloatArray, rate: Int): Double {
  if (sqrt(samples.sumOf { (it * it).toDouble() } / samples.size) < 0.008) return 0.0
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
    if (curve[lag] < 0.15) {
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
