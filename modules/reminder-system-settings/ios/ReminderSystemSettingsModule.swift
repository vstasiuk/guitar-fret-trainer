import ExpoModulesCore
import UIKit

public final class ReminderSystemSettingsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ReminderSystemSettings")
    AsyncFunction("open") { (promise: Promise) in
      guard let url = URL(string: UIApplication.openNotificationSettingsURLString) else {
        promise.resolve(false)
        return
      }
      UIApplication.shared.open(url, options: [:]) { opened in
        promise.resolve(opened)
      }
    }.runOnQueue(.main)
  }
}
