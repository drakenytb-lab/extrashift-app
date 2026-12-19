const fs = require('fs');
const path = require('path');
const { withAppDelegate, withDangerousMod } = require('@expo/config-plugins');

const MARKER = 'EXTRASHIFT_SHOT';
const E2E_MARKER = 'EXTRASHIFT_E2E';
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
  '    let args = ProcessInfo.processInfo.arguments',
  '    func launchValue(_ key: String) -> String {',
  '      let env = ProcessInfo.processInfo.environment[key] ?? ""',
  '      if !env.isEmpty { return env }',
  '      if let dashed = args.firstIndex(of: "--\\(key)"), dashed + 1 < args.count { return args[dashed + 1] }',
  '      if let bare = args.firstIndex(of: key), bare + 1 < args.count { return args[bare + 1] }',
  '      if let pair = args.first(where: { $0.hasPrefix("\\(key)=") }) {',
  '        return String(pair.dropFirst(key.count + 1))',
  '      }',
  '      return ""',
  '    }',
  '    let shot = launchValue("EXTRASHIFT_SHOT")',
  '    let e2e = launchValue("EXTRASHIFT_E2E")',
  '    NSLog("EXTRASHIFT_SHOT=\\(shot)")',
  '    NSLog("EXTRASHIFT_E2E=\\(e2e)")',
  '    var props: [AnyHashable: Any] = [:]',
  '    if !shot.isEmpty { props["shot"] = shot }',
  '    if !e2e.isEmpty { props["e2e"] = e2e }',
  '    return props.isEmpty ? nil : props',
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
      if (!contents.includes(MARKER) || !contents.includes(E2E_MARKER)) {
        if (contents.includes(SCENE_NEEDLE)) {
          contents = contents.replace(SCENE_NEEDLE, SCENE_REPLACEMENT);
        } else if (contents.includes('override var initialProperties')) {
          contents = contents.replace(
            /override var initialProperties: \[AnyHashable: Any\]\? \{[\s\S]*?\n  \}/,
            SCENE_REPLACEMENT.split('\n').slice(1).join('\n')
          );
        } else {
          throw new Error('SceneDelegate is missing ExpoAppSceneDelegate');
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
