package expo.modules.guitaraudio

import android.media.AudioAttributes
import android.media.SoundPool
import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.functions.Queues

class GuitarAudioModule : Module() {
  private companion object {
    const val tuningConfirmationSample = -1
    // Keep headroom as more of the bundled samples overlap in a strum.
    val strumVolumes = floatArrayOf(1f, 1f, 0.77f, 0.62f, 0.53f, 0.45f)
  }

  private var pool: SoundPool? = null
  private val sampleIds = mutableMapOf<Int, Int>()
  private val loaded = mutableSetOf<Int>()
  private val streams = mutableListOf<Int>()
  private val handler = Handler(Looper.getMainLooper())
  private var pending: List<Int> = emptyList()
  private var rate = 1f
  private var arpeggio = false
  private var generation = 0

  override fun definition() = ModuleDefinition {
    Name("GuitarAudio")
    AsyncFunction("play") { pitch: Int ->
      if (pitch in 36..83) play(listOf(pitch))
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("playTuningConfirmation") { play(listOf(tuningConfirmationSample)) }.runOnQueue(Queues.MAIN)
    AsyncFunction("playCalibrated") { pitch: Int, a4: Int ->
      if (pitch in 36..83 && a4 in 415..466) play(listOf(pitch), a4 / 440f)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("playChord") { pitches: List<Int>, sequential: Boolean ->
      if (pitches.size in 1..6 && pitches.all { it in 36..83 }) play(pitches, sequential = sequential)
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("stop") { stop() }.runOnQueue(Queues.MAIN)
    OnDestroy {
      handler.post {
        stop()
        pool?.release()
        pool = null
        loaded.clear()
        sampleIds.clear()
      }
    }
  }

  private fun stop() {
    generation++
    pending = emptyList()
    handler.removeCallbacksAndMessages(null)
    streams.forEach { pool?.stop(it) }
    streams.clear()
  }

  private fun play(samples: List<Int>, rate: Float = 1f, sequential: Boolean = false) {
    val context = appContext.reactContext ?: return
    stop()
    val sounds = pool ?: SoundPool.Builder()
      .setMaxStreams(6)
      .setAudioAttributes(AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_GAME)
        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
        .build())
      .build()
      .also { created ->
        pool = created
        created.setOnLoadCompleteListener { source, sample, status ->
          handler.post {
            if (pool === source && status == 0) {
              loaded.add(sample)
              startWhenReady(source)
            } else if (pool === source) {
              sampleIds.entries.removeAll { it.value == sample }
              if (pending.contains(sample)) stop()
            }
          }
        }
      }
    this.rate = rate
    arpeggio = sequential
    pending = samples.map { sample ->
      sampleIds.getOrPut(sample) {
        val filename = if (sample == tuningConfirmationSample) "tuning_confirmation.wav" else "guitar_$sample.wav"
        context.assets.openFd(filename).use { sounds.load(it, 1) }
      }
    }
    if (pending.contains(0)) {
      sampleIds.entries.removeAll { it.value == 0 }
      stop()
      return
    }
    startWhenReady(sounds)
  }

  private fun startWhenReady(sounds: SoundPool) {
    if (pending.isEmpty() || !pending.all { it in loaded }) return
    val samples = pending
    pending = emptyList()
    val token = generation
    val volume = if (arpeggio) 0.95f else strumVolumes[samples.size - 1]
    samples.forEachIndexed { i, sample ->
      handler.postDelayed({
        if (generation == token && pool === sounds) {
          val stream = sounds.play(sample, volume, volume, 1, 0, rate)
          if (stream != 0) streams.add(stream)
        }
      }, i * if (arpeggio) 160L else 12L)
    }
  }
}
