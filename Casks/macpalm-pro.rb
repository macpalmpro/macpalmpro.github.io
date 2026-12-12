cask "macpalm-pro" do
  version "1.0.3"
  sha256 "a54eddf0c150e777ac4dcb66cf31ebf66a2a44964d5f272c839a2ac3bf444274"

  url "https://github.com/macpalmpro/macpalmpro.github.io/releases/download/v#{version}/MacPalm-Pro.zip"
  name "MacPalm Pro"
  desc "Custom shortcuts triggered by taps on the palm rests of a MacBook"
  homepage "https://macpalmpro.github.io/"

  auto_updates true
  depends_on arch: :arm64
  depends_on macos: :sonoma

  app "MacPalm Pro.app"
end
