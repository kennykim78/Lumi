// Tests of the earlier today screen serve the KR config with the chat screen turned off.
// The chat screen has its own tests (web/v2TodayTalk.test.js).
export function earlierTodayConfig(path, body) {
  if (!String(path).replaceAll('\\', '/').endsWith('locale/kr/config.json')) return body;
  const config = JSON.parse(String(body));
  config.features.v2TodayTalk = false;
  return JSON.stringify(config);
}
