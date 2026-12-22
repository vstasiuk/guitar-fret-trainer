package expo.modules.metronome

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Handler
import android.os.HandlerThread
import android.os.Looper
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.roundToInt
import kotlin.math.sin

private const val sampleRate = 48000
private const val chunkFrames = 480
private const val lookaheadFrames = 3840
private const val positionMask = 0xffffffffL

private data class Rhythm(val meter: String, val divisions: Int, val accent: Boolean, val exercise: Int) {
  val beats = if (meter == "6/8") 2 else meter[0].digitToInt()
}

private data class Beat(val frame: Long, val index: Int, val subdivision: Int, val bar: Int, val rhythm: Rhythm) {
  fun event() = mapOf(
    "beat" to index, "subdivision" to subdivision, "bar" to bar, "meter" to rhythm.meter,
    "divisions" to rhythm.divisions, "accent" to rhythm.accent, "exercise" to rhythm.exercise
  )
}

private class Playback(val output: AudioTrack, bpm: Int, initialRhythm: Rhythm) {
  private var requested = initialRhythm
  private var step = bpm / (sampleRate * 60.0)
  private var requestedStep = step
  private var rhythm = initialRhythm
  // Keep the fractional beat when BPM changes. Latch the rhythm on primary clicks.
  private var phase = 1.0
  private var beat = -1
  private var subdivision = -1
  private var bar = 0
  private var click = 0
  private var clickOffset = 1200
  private val events = ArrayDeque<Beat>()
  private val pcm = ShortArray(chunkFrames)
  private var offset = chunkFrames
  private var written = 0L
  private var lastPosition = 0L
  private var played = 0L
  private val bufferFrames = output.bufferSizeInFrames

  fun update(bpm: Int, rhythm: Rhythm, onBeat: Boolean) {
    requestedStep = bpm / (sampleRate * 60.0)
    requested = rhythm
    if (!onBeat) step = requestedStep
  }

  fun fill(position: Long) {
    val target = position + bufferFrames
    while (written < target) {
      if (offset == chunkFrames) {
        render()
        offset = 0
      }
      val count = minOf(chunkFrames - offset, (target - written).toInt())
      val result = output.write(pcm, offset, count, AudioTrack.WRITE_NON_BLOCKING)
      check(result >= 0) { "AudioTrack write failed: $result" }
      if (result == 0) return
      offset += result
      written += result
    }
  }

  private fun render() {
    for (i in pcm.indices) {
      if (phase >= 1) {
        phase -= 1
        step = requestedStep
        val newExercise = requested.exercise >= 0 && requested.exercise != rhythm.exercise
        if (beat < 0 || newExercise) {
          beat = 0
          bar = 0
        } else if (requested.meter != rhythm.meter || beat + 1 == rhythm.beats) {
          beat = 0
          bar += 1
        } else {
          beat += 1
        }
        rhythm = requested
        subdivision = -1
      }
      val tick = (phase * rhythm.divisions).toInt()
      if (tick != subdivision) {
        subdivision = tick
        click = if (tick > 0) 0 else if (rhythm.accent && beat == 0) 2 else 1
        clickOffset = 0
        events.addLast(Beat(written + i, beat, tick, bar, rhythm))
      }
      pcm[i] = if (clickOffset < 1200) clicks[click][clickOffset++] else 0
      phase += step
    }
  }

  fun position(): Long {
    val position = output.playbackHeadPosition.toLong() and positionMask
    played += (position - lastPosition) and positionMask
    lastPosition = position
    return played
  }

  fun latestBeat(at: Long): Beat? {
    var latest: Beat? = null
    while (events.firstOrNull()?.let { it.frame <= at } == true) latest = events.removeFirst()
    return latest
  }

  private companion object {
    val clicks = listOf(750.0 to 0.40, 1100.0 to 0.65, 1760.0 to 0.95).map { (hz, volume) ->
      ShortArray(1200) { i ->
        val envelope = minOf(1.0, i / 48.0) * exp(-i / (sampleRate * 0.006))
        (32767 * volume * envelope * sin(2 * PI * hz * i / sampleRate)).roundToInt().toShort()
      }
    }
  }
}

class MetronomeModule : Module() {
  private val main = Handler(Looper.getMainLooper())
  private val thread = HandlerThread("guitar.metronome.audio", android.os.Process.THREAD_PRIORITY_AUDIO)
  private val audioWorker = lazy {
    thread.start()
    Handler(thread.looper)
  }
  private val audio by audioWorker
  private var playback: Playback? = null
  private var ticker: Runnable? = null
  @Volatile private var activeRun: Any? = null

  override fun definition() = ModuleDefinition {
    Name("Metronome")
    Events("onBeat", "onPlaybackError")
    AsyncFunction("startLive") { bpm: Int, meter: String, divisions: Int, accent: Boolean, exercise: Int, promise: Promise ->
      submit(promise) {
        val rhythm = validate(bpm, meter, divisions, accent, exercise)
        stop()
        start(bpm, rhythm)
      }
    }
    AsyncFunction("update") { bpm: Int, meter: String, divisions: Int, accent: Boolean, exercise: Int, onBeat: Boolean, promise: Promise ->
      submit(promise) {
        val rhythm = validate(bpm, meter, divisions, accent, exercise)
        playback?.update(bpm, rhythm, onBeat)
      }
    }
    AsyncFunction("stop") { promise: Promise -> submit(promise) { stop() } }
    OnDestroy {
      if (audioWorker.isInitialized()) {
        audio.post {
          stop()
          thread.quitSafely()
        }
      }
    }
  }

  private fun submit(promise: Promise, operation: () -> Unit) {
    val submitted = audio.post {
      try {
        operation()
        promise.resolve()
      } catch (error: Exception) {
        promise.reject("ERR_METRONOME", error.message, error)
      }
    }
    if (!submitted) promise.reject("ERR_METRONOME", "Audio worker is closed", null)
  }

  private fun validate(bpm: Int, meter: String, divisions: Int, accent: Boolean, exercise: Int): Rhythm {
    require(bpm in 10..500 && meter in listOf("2/4", "3/4", "4/4", "6/8") && divisions in 1..4)
    return Rhythm(meter, divisions, accent, exercise)
  }

  private fun start(bpm: Int, rhythm: Rhythm) {
    val minimum = AudioTrack.getMinBufferSize(sampleRate, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT)
    check(minimum > 0)
    val output = AudioTrack.Builder()
      .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
      .setAudioFormat(AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(sampleRate).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
      .setTransferMode(AudioTrack.MODE_STREAM)
      .setBufferSizeInBytes(maxOf(minimum, lookaheadFrames * 2))
      .build()
    val playing = try {
      check(output.state == AudioTrack.STATE_INITIALIZED)
      Playback(output, bpm, rhythm).also {
        it.fill(0)
        output.play()
      }
    } catch (error: Exception) {
      output.release()
      throw error
    }
    playback = playing
    val run = Any()
    activeRun = run
    val callback = object : Runnable {
      override fun run() {
        if (playback !== playing) return
        try {
          val position = playing.position()
          playing.fill(position)
          playing.latestBeat(position)?.let { beat ->
            main.post { if (activeRun === run) sendEvent("onBeat", beat.event()) }
          }
        } catch (_: Exception) {
          stop(invalidateRun = false)
          main.post { if (activeRun === run) sendEvent("onPlaybackError", emptyMap<String, Any>()) }
          return
        }
        audio.postDelayed(this, 8)
      }
    }
    ticker = callback
    audio.post(callback)
  }

  private fun stop(invalidateRun: Boolean = true) {
    if (invalidateRun) activeRun = null
    ticker?.let { audio.removeCallbacks(it) }
    ticker = null
    val output = playback?.output
    playback = null
    output?.release()
  }
}
