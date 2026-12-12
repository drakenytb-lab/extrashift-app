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
  '  override func sceneDidBecomeActive(_ scene: UIScene) {',
  '    super.sceneDidBecomeActive(scene)',
  '    guard let shot = ProcessInfo.processInfo.environment["EXTRASHIFT_SHOT"], !shot.isEmpty,',
  '          let url = URL(string: "extrashift://shot?\\(shot)") else { return }',
  '    let deliver = {',
  '      _ = RCTLinkingManager.application(UIApplication.shared, open: url, options: [:])',
  '    }',
  '    DispatchQueue.main.asyncAfter(deadline: .now() + 1, execute: deliver)',
  '    DispatchQueue.main.asyncAfter(deadline: .now() + 4, execute: deliver)',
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
        if (!contents.includes('import React')) {
          contents = `import React\n${contents}`;
        }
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
