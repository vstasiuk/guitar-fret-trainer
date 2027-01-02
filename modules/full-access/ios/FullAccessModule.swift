import ExpoModulesCore
import Foundation
import StoreKit

private let productID = "app.frettrainer.guitar.full_access"
private let cutoffKey = "GNQFreeDownloadCutoverUTC"

private enum FullAccessError: Error {
  case unverified
  case unavailable
}

public final class FullAccessModule: Module {
  private var updates: Task<Void, Never>?

  public func definition() -> ModuleDefinition {
    Name("FullAccess")
    Events("purchaseChanged")

    OnCreate { [self] in
      self.updates = Task { [weak self] in
        for await result in Transaction.updates {
          guard case .verified(let transaction) = result, transaction.productID == productID else { continue }
          await transaction.finish()
          self?.sendEvent("purchaseChanged")
        }
      }
    }
    OnDestroy { self.updates?.cancel() }

    AsyncFunction("access") { () async throws -> String in
      try await self.access()
    }
    AsyncFunction("price") { () async throws -> String in
      try await self.product().displayPrice
    }
    AsyncFunction("purchase") { () async throws -> String in
      let access = try await self.access()
      guard access == "free" else { return access }
      let product = try await self.product()
      return try await self.purchase(product)
    }
    AsyncFunction("restore") { () async throws -> String in
      try await AppStore.sync()
      do {
        return try await self.access()
      } catch FullAccessError.unverified {
        _ = try await AppTransaction.refresh()
        return try await self.access()
      }
    }
  }

  private var cutoff: Date? {
    guard let value = Bundle.main.object(forInfoDictionaryKey: cutoffKey) as? String else { return nil }
    return ISO8601DateFormatter().date(from: value)
  }

  private func access() async throws -> String {
    let cutoff = self.cutoff
    let appTransaction = try? await AppTransaction.shared
    if case .verified(let app) = appTransaction {
      if app.environment == .production {
        guard let cutoff else { return "included" }
        if app.originalPurchaseDate < cutoff { return "legacy" }
      }
    } else if cutoff == nil {
      return "included"
    }

    if let entitlement = await Transaction.currentEntitlement(for: productID),
       case .verified(let transaction) = entitlement, transaction.revocationDate == nil {
      return "purchased"
    }

    guard case .verified = appTransaction else { throw FullAccessError.unverified }
    return "free"
  }

  private func product() async throws -> Product {
    guard let product = try await Product.products(for: [productID]).first,
          product.type == .nonConsumable else { throw FullAccessError.unavailable }
    return product
  }

  @MainActor
  private func purchase(_ product: Product) async throws -> String {
    switch try await product.purchase() {
    case .success(let verification):
      guard case .verified(let transaction) = verification else { throw FullAccessError.unverified }
      await transaction.finish()
      return transaction.revocationDate == nil ? "purchased" : "free"
    case .pending:
      return "pending"
    case .userCancelled:
      return "cancelled"
    @unknown default:
      throw FullAccessError.unavailable
    }
  }
}
