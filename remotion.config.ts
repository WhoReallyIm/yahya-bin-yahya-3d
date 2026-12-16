import { Config } from "@remotion/cli/config";

// WebGL2 lewat ANGLE + SwiftShader (CPU) agar jalan di GitHub Actions ubuntu-latest tanpa GPU.
Config.setChromiumFlags({
  "use-gl": "angle",
  "use-angle": "swiftshader",
  "enable-unsafe-swiftshader": true,
  "ignore-gpu-blocklist": true,
});
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setCrf(18);
Config.setMuted(true); // video murni visual, tanpa audio
Config.setDelayRenderTimeoutInMilliseconds(240000);
Config.setOverwriteOutput(true);
