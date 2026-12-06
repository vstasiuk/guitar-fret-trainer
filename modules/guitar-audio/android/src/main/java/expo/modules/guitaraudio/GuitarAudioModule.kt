package expo.modules.guitaraudio

import android.media.AudioAttributes
import android.media.SoundPool
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class GuitarAudioModule : Module() {
  private var pool: SoundPool? = null
  private val sampleIds = mutableMapOf<Int, Int>()
  private val loaded = mutableSetOf<Int>()
  private var pending: Int? = null
  private var stream = 0
  private var pendingRate = 1f

  override fun definition() = ModuleDefinition {
    Name("GuitarAudio")

    AsyncFunction("play") { pitch: Int ->
      if (pitch in 36..83) play(pitch)
    }.runOnQueue(expo.modules.kotlin.functions.Queues.MAIN)

    AsyncFunction("playCalibrated") { pitch: Int, a4: Int ->
      if (pitch in 36..83 && a4 in 415..466) play(pitch, a4 / 440f)
    }.runOnQueue(expo.modules.kotlin.functions.Queues.MAIN)

    AsyncFunction("stop") {
      pending = null
      pool?.stop(stream)
    }.runOnQueue(expo.modules.kotlin.functions.Queues.MAIN)

    OnDestroy {
      pool?.release()
      pool = null
    }
  }

  private fun play(pitch: Int, rate: Float = 1f) {
    val context = appContext.reactContext ?: return
    val sounds = pool ?: SoundPool.Builder()
      .setMaxStreams(1)
      .setAudioAttributes(AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_GAME)
        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
        .build())
      .build()
      .also { created ->
        pool = created
        created.setOnLoadCompleteListener { source, sample, status ->
          if (status == 0 && pool === source) {
            loaded.add(sample)
            if (pending == sample) start(source, sample)
          }
        }
      }

    sounds.stop(stream)
    pending = null
    pendingRate = rate
    val sample = sampleIds.getOrPut(pitch) {
      context.assets.openFd("guitar_$pitch.wav").use { sounds.load(it, 1) }
    }
    if (sample in loaded) start(sounds, sample) else pending = sample
  }

  private fun start(sounds: SoundPool, sample: Int) {
    pending = null
    stream = sounds.play(sample, 1f, 1f, 1, 0, pendingRate)
  }
}
