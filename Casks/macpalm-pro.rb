cask "macpalm-pro" do
  version "1.0.5"
  sha256 "1f9e6325f09f94317af1a9e5526429ebfa5d7dfce22cc1518b3b642a603e4f6f"

  url "https://github.com/macpalmpro/macpalmpro.github.io/releases/download/v#{version}/MacPalm-Pro-#{version}.dmg"
  name "MacPalm Pro"
  desc "Custom shortcuts triggered by taps on the palm rests of a MacBook"
  homepage "https://macpalmpro.github.io/"

  auto_updates true
  depends_on arch: :arm64
  depends_on macos: :sonoma

  app "MacPalm Pro.app"
end
