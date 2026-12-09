const { withPodfile } = require('@expo/config-plugins');

const UNSIGNED_MARKER = '# @extrashift-unsigned-ios-signing';

function buildUnsignedRubySnippet(installerVar) {
  return [
    `    ${UNSIGNED_MARKER}`,
    `    ${installerVar}.pods_project.targets.each do |target|`,
    `      target.build_configurations.each do |config|`,
    `        config.build_settings['EXPANDED_CODE_SIGN_IDENTITY'] = ''`,
    `        config.build_settings['CODE_SIGNING_REQUIRED'] = 'NO'`,
    `        config.build_settings['CODE_SIGNING_ALLOWED'] = 'NO'`,
    `      end`,
    `    end`,
    `    if ${installerVar}.respond_to?(:target_installation_results) && ${installerVar}.target_installation_results`,
    `      ${installerVar}.target_installation_results.pod_target_installation_results.each do |_pod_name, target_installation_result|`,
    `        target_installation_result.resource_bundle_targets.each do |resource_bundle_target|`,
    `          resource_bundle_target.build_configurations.each do |config|`,
    `            config.build_settings['EXPANDED_CODE_SIGN_IDENTITY'] = ''`,
    `            config.build_settings['CODE_SIGNING_REQUIRED'] = 'NO'`,
    `            config.build_settings['CODE_SIGNING_ALLOWED'] = 'NO'`,
    `          end`,
    `        end`,
    `      end`,
    `    end`,
  ].join('\n');
}

function findMatchingParenEnd(text, openParenIndex) {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inComment = false;

  for (let i = openParenIndex; i < text.length; i++) {
    const ch = text[i];
    const prev = i > 0 ? text[i - 1] : '';

    if (inComment) {
      if (ch === '\n') inComment = false;
      continue;
    }
    if (inSingle) {
      if (ch === "'" && prev !== '\\') inSingle = false;
      continue;
    }
    if (inDouble) {
      if (ch === '"' && prev !== '\\') inDouble = false;
      continue;
    }

    if (ch === '#') {
      inComment = true;
    } else if (ch === "'") {
      inSingle = true;
    } else if (ch === '"') {
      inDouble = true;
    } else if (ch === '(') {
      depth++;
    } else if (ch === ')') {
      depth--;
      if (depth === 0) {
        return i;
      }
    }
  }
  return -1;
}

/**
 * Injects unsigned CocoaPods build settings into a Podfile post_install hook.
 * Idempotent: returns podfileContent unchanged if already injected.
 */
function injectUnsignedPodSigning(podfileContent) {
  if (podfileContent.includes(UNSIGNED_MARKER)) {
    return podfileContent;
  }

  const postInstallMatch = /^[ \t]*post_install\s+do\s+\|(\w+)\|/m.exec(podfileContent);
  if (!postInstallMatch) {
    const snippet = buildUnsignedRubySnippet('installer');
    return `${podfileContent.trimEnd()}\n\npost_install do |installer|\n${snippet}\nend\n`;
  }

  const installerVar = postInstallMatch[1] || 'installer';
  const snippet = buildUnsignedRubySnippet(installerVar);
  const postInstallIdx = postInstallMatch.index;
  const afterPostInstall = podfileContent.slice(postInstallIdx);

  const rnMatch = /react_native_post_install\s*\(/.exec(afterPostInstall);
  if (rnMatch) {
    const openParenGlobal = postInstallIdx + rnMatch.index + rnMatch[0].length - 1;
    const closeParenGlobal = findMatchingParenEnd(podfileContent, openParenGlobal);
    if (closeParenGlobal !== -1) {
      const lineEnd = podfileContent.indexOf('\n', closeParenGlobal);
      const insertAt = lineEnd === -1 ? podfileContent.length : lineEnd + 1;
      return (
        podfileContent.slice(0, insertAt) +
        snippet +
        '\n' +
        podfileContent.slice(insertAt)
      );
    }
  }

  const insertAt = postInstallIdx + postInstallMatch[0].length;
  return (
    podfileContent.slice(0, insertAt) +
    '\n' +
    snippet +
    podfileContent.slice(insertAt)
  );
}

const withUnsignedIosBuild = (config) => {
  if (process.env.UNSIGNED_IOS_BUILD !== '1') {
    return config;
  }

  return withPodfile(config, (modConfig) => {
    modConfig.modResults.contents = injectUnsignedPodSigning(
      modConfig.modResults.contents
    );
    return modConfig;
  });
};

module.exports = withUnsignedIosBuild;
module.exports.injectUnsignedPodSigning = injectUnsignedPodSigning;
module.exports.UNSIGNED_MARKER = UNSIGNED_MARKER;
