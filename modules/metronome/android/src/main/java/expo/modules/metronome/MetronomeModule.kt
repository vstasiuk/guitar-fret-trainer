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
import org.json.JSONObject
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.roundToInt
import kotlin.math.sin

private const val sampleRate = 48000
private const val chunkFrames = 480
// Leave a gap even at 500 BPM with four subdivisions (30 ms between clicks).
private const val clickFrames = sampleRate * 28 / 1000
private const val releaseFrames = sampleRate * 0.006
private const val lookaheadFrames = 3840
private const val positionMask = 0xffffffffL

private fun beatsInBar(meter: String) = if (meter == "6/8") 2 else meter[0].digitToInt()

private data class Rhythm(val bpm: Int, val meter: String, val divisions: Int, val sounds: List<Int>,
                          val subdivisionMask: Int, val exercise: Int) {
  val beats = beatsInBar(meter)

  fun sound(beat: Int, subdivision: Int): Int {
    if (subdivision == 0) return sounds[beat]
    return if (subdivisionMask and (1 shl subdivision) == 0) 3 else 0
  }

  companion object {
    fun decode(json: JSONObject): Rhythm {
      val bpm = json.getInt("bpm")
      val meter = json.getString("meter")
      val divisions = json.getInt("divisions")
      val sounds = json.getJSONArray("sounds")
      val mask = json.getInt("subdivisionMask")
      require(bpm in 10..500 && meter in listOf("2/4", "3/4", "4/4", "6/8", "5/8", "5/4", "7/8", "7/4") && divisions in 1..4)
      val soundCount = maxOf(4, beatsInBar(meter))
      require(sounds.length() == soundCount && mask in 0..14)
      val clickSounds = List(soundCount) { sounds.getInt(it).also { sound -> require(sound in 0..3) } }
      return Rhythm(bpm, meter, divisions, clickSounds, mask, json.getInt("exercise"))
    }
  }
}

private data class Track(val loop: Boolean, val blocks: List<Block>) {
  data class Block(val rhythm: Rhythm, val bars: Int, val ramp: Ramp?) {
    data class Ramp(val every: Int, val step: Int, val maxBpm: Int)

    fun bpm(bar: Int): Int {
      val increase = ramp ?: return rhythm.bpm
      return minOf(increase.maxBpm.toLong(), rhythm.bpm + (bar / increase.every).toLong() * increase.step).toInt()
    }
  }

  companion object {
    fun decode(json: JSONObject): Track {
      val blocks = json.getJSONArray("blocks")
      require(blocks.length() > 0)
      val decoded = List(blocks.length()) { index ->
        val block = blocks.getJSONObject(index)
        val rhythm = Rhythm.decode(block.getJSONObject("rhythm"))
        val bars = block.getInt("bars")
        require(bars > 0)
        val ramp = block.optJSONObject("ramp")?.let {
          val every = it.getInt("every")
          val step = it.getInt("step")
          val maxBpm = it.getInt("maxBpm")
          require(every > 0 && step in 1..500 && maxBpm in rhythm.bpm..500)
          Block.Ramp(every, step, maxBpm)
        }
        Block(rhythm, bars, ramp)
      }
      return Track(json.getBoolean("loop"), decoded)
    }
  }
}

private data class Beat(val frame: Long, val index: Int, val subdivision: Int, val bar: Int,
                        val rhythm: Rhythm, val sound: Int, val bpm: Int, val block: Int) {
  fun event() = mapOf(
    "beat" to index, "subdivision" to subdivision, "bar" to bar, "meter" to rhythm.meter,
    "divisions" to rhythm.divisions, "sound" to sound, "exercise" to rhythm.exercise, "bpm" to bpm, "block" to block
  )
}

private class Playback(val output: AudioTrack, initialRhythm: Rhythm, private val track: Track? = null) {
  private var requested = initialRhythm
  private var step = initialRhythm.bpm / (sampleRate * 60.0)
  private var bpm = initialRhythm.bpm
  private var block = 0
  var finishFrame: Long? = null
    private set
  private var rhythm = initialRhythm
  // Keep the fractional beat when BPM changes. Latch the rhythm on primary clicks.
  private var phase = 1.0
  private var beat = -1
  private var subdivision = -1
  private var bar = 0
  private var click = 0
  private var clickOffset = clickFrames
  private val events = ArrayDeque<Beat>()
  private val pcm = ShortArray(chunkFrames)
  private var offset = chunkFrames
  private var written = 0L
  private var lastPosition = 0L
  private var played = 0L
  private val bufferFrames = output.bufferSizeInFrames

  fun update(rhythm: Rhythm, onBeat: Boolean) {
    if (track != null) return
    requested = rhythm
    if (!onBeat) setTempo(rhythm.bpm)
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
      if (finishFrame != null) {
        pcm[i] = 0
        continue
      }
      if (phase >= 1) {
        phase -= 1
        if (!advanceBeat()) {
          finishFrame = written + i
          pcm[i] = 0
          continue
        }
        subdivision = -1
      }
      val tick = (phase * rhythm.divisions).toInt()
      if (tick != subdivision) {
        subdivision = tick
        click = rhythm.sound(beat, tick)
        clickOffset = if (click == 3) clickFrames else 0
        events.addLast(Beat(written + i, beat, tick, bar, rhythm, click, bpm, if (track == null) -1 else block))
      }
      pcm[i] = if (clickOffset < clickFrames) clicks[click][clickOffset++] else 0
      phase += step
    }
  }

  private fun setTempo(value: Int) {
    bpm = value
    step = value / (sampleRate * 60.0)
  }

  private fun advanceBeat(): Boolean {
    if (track != null) {
      beat += 1
      if (beat == rhythm.beats) {
        beat = 0
        bar += 1
        if (bar == track.blocks[block].bars) {
          if (block + 1 < track.blocks.size) block += 1
          else if (track.loop) block = 0
          else return false
          bar = 0
        }
        val next = track.blocks[block]
        rhythm = next.rhythm
        setTempo(next.bpm(bar))
      }
      return true
    }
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
    setTempo(rhythm.bpm)
    return true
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
    val clicks = listOf(750.0 to 0.54, 1100.0 to 0.80, 1760.0 to 0.97).map { (hz, volume) ->
      ShortArray(clickFrames) { i ->
        val attack = minOf(1.0, i / 48.0)
        val release = minOf(1.0, (clickFrames - 1 - i) / releaseFrames)
        val envelope = attack * exp(-i / (sampleRate * 0.010)) * release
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
    Events("onBeat", "onPlaybackError", "onTrackEnd")
    AsyncFunction("startPattern") { settings: String, promise: Promise ->
      submit(promise) {
        val rhythm = Rhythm.decode(JSONObject(settings))
        start(rhythm)
      }
    }
    AsyncFunction("startTrack") { settings: String, promise: Promise ->
      submit(promise) {
        val track = Track.decode(JSONObject(settings))
        start(track.blocks.first().rhythm, track)
      }
    }
    AsyncFunction("updatePattern") { settings: String, onBeat: Boolean, promise: Promise ->
      submit(promise) {
        val rhythm = Rhythm.decode(JSONObject(settings))
        playback?.update(rhythm, onBeat)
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

  private fun start(rhythm: Rhythm, track: Track? = null) {
    stop()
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
      Playback(output, rhythm, track).also {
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
          val end = playing.finishFrame
          if (end != null && position >= end) {
            finish(run, "onTrackEnd")
            return
          }
          playing.fill(position)
          playing.latestBeat(position)?.let { beat ->
            main.post { if (activeRun === run) sendEvent("onBeat", beat.event()) }
          }
        } catch (_: Exception) {
          finish(run, "onPlaybackError")
          return
        }
        audio.postDelayed(this, 8)
      }
    }
    ticker = callback
    audio.post(callback)
  }

  private fun finish(run: Any, event: String) {
    stop(invalidateRun = false)
    main.post { if (activeRun === run) sendEvent(event, emptyMap<String, Any>()) }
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
