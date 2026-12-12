cask "macpalm-pro" do
  version "1.0.4"
  sha256 "9accae5a3f313c9f0e7d8491c13862aadcb600e646c25ed41fea42576b5c15ec"

  url "https://github.com/macpalmpro/macpalmpro.github.io/releases/download/v#{version}/MacPalm-Pro-#{version}.dmg"
  name "MacPalm Pro"
  desc "Custom shortcuts triggered by taps on the palm rests of a MacBook"
  homepage "https://macpalmpro.github.io/"

  auto_updates true
  depends_on arch: :arm64
  depends_on macos: :sonoma

  app "MacPalm Pro.app"
end
