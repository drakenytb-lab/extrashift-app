const fs = require('fs');
const path = require('path');
const { withAppDelegate, withDangerousMod } = require('@expo/config-plugins');

const MARKER = 'EXTRASHIFT_SHOT';
const LAUNCH_NEEDLE = 'return super.application(application, didFinishLaunchingWithOptions: launchOptions)';
const LAUNCH_REPLACEMENT = [
  'var shotOptions = launchOptions ?? [:]',
  '    if let shot = ProcessInfo.processInfo.environment["EXTRASHIFT_SHOT"], !shot.isEmpty,',
  '       let shotURL = URL(string: "extrashift://shot?\\(shot)") {',
  '      shotOptions[.url] = shotURL',
  '    }',
  '    return super.application(application, didFinishLaunchingWithOptions: shotOptions)',
].join('\n');

const SCENE_NEEDLE = 'class SceneDelegate: ExpoAppSceneDelegate {';
const SCENE_REPLACEMENT = [
  'class SceneDelegate: ExpoAppSceneDelegate {',
  '  override var initialProperties: [AnyHashable: Any]? {',
  '    let env = ProcessInfo.processInfo.environment["EXTRASHIFT_SHOT"] ?? ""',
  '    let args = ProcessInfo.processInfo.arguments',
  '    let arg = args.firstIndex(of: "--EXTRASHIFT_SHOT").flatMap { index -> String? in',
  '      let next = index + 1',
  '      return next < args.count ? args[next] : nil',
  '    } ?? ""',
  '    let shot = !env.isEmpty ? env : arg',
  '    NSLog("EXTRASHIFT_SHOT=\\(shot)")',
  '    return shot.isEmpty ? nil : ["shot": shot]',
  '  }',
].join('\n');

function withIosShotLaunch(config) {
  config = withAppDelegate(config, (config) => {
    const contents = config.modResults.contents;
    if (!contents.includes(MARKER) && contents.includes(LAUNCH_NEEDLE)) {
      config.modResults.contents = contents.replace(LAUNCH_NEEDLE, LAUNCH_REPLACEMENT);
    }
    return config;
  });
  return withDangerousMod(config, [
    'ios',
    (config) => {
      const root = config.modRequest.platformProjectRoot;
      const scene = findSceneDelegate(root);
      if (!scene) return config;
      let contents = fs.readFileSync(scene, 'utf8');
      if (!contents.includes(MARKER)) {
        if (!contents.includes(SCENE_NEEDLE)) {
          throw new Error('SceneDelegate is missing ExpoAppSceneDelegate');
        }
        contents = contents.replace(SCENE_NEEDLE, SCENE_REPLACEMENT);
        fs.writeFileSync(scene, contents);
      }
      return config;
    },
  ]);
}

function findSceneDelegate(root) {
  const entries = fs.readdirSync(root, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const candidate = path.join(root, entry.name, 'SceneDelegate.swift');
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

module.exports = withIosShotLaunch;
