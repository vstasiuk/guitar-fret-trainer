import ExpoModulesCore
import UIKit

public final class FretboardOrientationSubscriber: ExpoAppDelegateSubscriber {
  fileprivate static var mask: UIInterfaceOrientationMask = .portrait

  public func application(_ application: UIApplication, supportedInterfaceOrientationsFor window: UIWindow?) -> UIInterfaceOrientationMask {
    Self.mask
  }
}

public final class FretboardOrientationModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FretboardOrientation")
    AsyncFunction("setLandscape") { (landscape: Bool) in
      guard let scene = UIApplication.shared.connectedScenes
        .compactMap({ $0 as? UIWindowScene })
        .first(where: { $0.activationState == .foregroundActive || $0.activationState == .foregroundInactive })
      else { throw NSError(domain: "FretboardOrientation", code: 1) }
      let mask: UIInterfaceOrientationMask = landscape ? .landscape : .portrait
      FretboardOrientationSubscriber.mask = mask
      scene.windows.forEach { $0.rootViewController?.setNeedsUpdateOfSupportedInterfaceOrientations() }
      scene.requestGeometryUpdate(.iOS(interfaceOrientations: mask)) { error in
        NSLog("Fretboard orientation request failed: %@", error.localizedDescription)
      }
    }.runOnQueue(.main)
  }
}
