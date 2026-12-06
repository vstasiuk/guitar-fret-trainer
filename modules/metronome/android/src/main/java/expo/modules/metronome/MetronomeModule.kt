package expo.modules.metronome

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.functions.Queues
import kotlin.math.*

class MetronomeModule : Module() {
  private val main = Handler(Looper.getMainLooper())
  private var track: AudioTrack? = null
  private var ticker: Runnable? = null

  override fun definition() = ModuleDefinition {
    Name("Metronome")
    Events("onBeat")
    AsyncFunction("start") { bpm: Int, beats: Int, subdivision: Int, accent: Boolean ->
      stop()
      require(bpm in 30..240 && beats in 2..4 && subdivision in 1..4)
      val rate = 48000
      val ticks = beats * subdivision
      val frames = (rate * 60.0 * beats / bpm).roundToInt()
      val pcm = ShortArray(frames)
      for (tick in 0 until ticks) {
        val start = (tick.toDouble() * frames / ticks).roundToInt()
        val strong = accent && tick == 0
        val primary = tick % subdivision == 0
        val hz = if (strong) 1760.0 else if (primary) 1100.0 else 750.0
        val volume = if (strong) 0.95 else if (primary) 0.65 else 0.40
        for (i in 0 until minOf(rate / 40, frames - start)) {
          val envelope = minOf(1.0, i / 48.0) * exp(-i / (rate * 0.006))
          pcm[start+i] = (32767 * volume * envelope * sin(2 * PI * hz * i / rate)).roundToInt().toShort()
        }
      }
      val output = AudioTrack.Builder()
        .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
        .setAudioFormat(AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(rate).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
        .setTransferMode(AudioTrack.MODE_STATIC).setBufferSizeInBytes(pcm.size * 2).build()
      try {
        check(output.state == AudioTrack.STATE_INITIALIZED || output.state == AudioTrack.STATE_NO_STATIC_DATA)
        check(output.write(pcm, 0, pcm.size) == pcm.size)
        check(output.setLoopPoints(0, frames, -1) == AudioTrack.SUCCESS)
        output.play()
        track = output
        var last = -1L
        val callback = object : Runnable {
          override fun run() {
            if (track !== output) return
            val position = output.playbackHeadPosition.toLong() and 0xffffffffL
            val index = floor(position.toDouble() * ticks / frames).toLong()
            if (index != last) {
              last = index
              val tick = (index % ticks).toInt()
              sendEvent("onBeat", mapOf("beat" to tick / subdivision, "subdivision" to tick % subdivision, "bar" to (index / ticks).toInt()))
            }
            main.postDelayed(this, 12)
          }
        }
        ticker = callback
        main.post(callback)
      } catch (e: Exception) {
        track = null
        output.release()
        throw e
      }
    }.runOnQueue(Queues.MAIN)
    AsyncFunction("stop") { stop() }.runOnQueue(Queues.MAIN)
    OnDestroy { stop() }
  }

  private fun stop() {
    ticker?.let { main.removeCallbacks(it) }
    ticker = null
    track?.let { output -> try { output.stop() } finally { output.release() } }
    track = null
  }
}
