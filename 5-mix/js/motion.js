/* 시연용: 주소 뒤에 ?motion=1 이 있으면 기기의 "모션 줄이기" 설정과 상관없이 모션을 켠다 */
(function () {
  if (!/[?&]motion=1/.test(location.search)) return;
  Array.prototype.forEach.call(document.styleSheets, function (sheet) {
    var rules;
    try { rules = sheet.cssRules; } catch (e) { return; }
    Array.prototype.forEach.call(rules, function (rule) {
      if (!rule.media || rule.media.mediaText.indexOf('prefers-reduced-motion') < 0) return;
      rule.media.mediaText = /no-preference/.test(rule.media.mediaText) ? 'all' : 'not all';
    });
  });
})();
