package expo.modules.fretboardorientation

import android.content.pm.ActivityInfo
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class FretboardOrientationModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("FretboardOrientation")
    AsyncFunction("setLandscape") { landscape: Boolean ->
      val activity = appContext.currentActivity ?: error("No active activity")
      activity.requestedOrientation = if (landscape)
        ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE else ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
    }.runOnQueue(Queues.MAIN)
  }
}
