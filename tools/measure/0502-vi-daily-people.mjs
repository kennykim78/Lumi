import assert from 'node:assert/strict';
import {beforeViNight} from './0504-vi-night.mjs';
import { createHash } from 'node:crypto';

const hash = s => createHash('sha256').update(s).digest('hex');
/** The vi daily-people pack had 2 lines per key until 0502. Older locks see the old bytes. */
export const viPacks = [
  { path: 'content/vi/daily-people.json', afterSha256: 'ead3b036ed7b1643fe45368ca25b3e278b30c280dfa460535a26261668ed94c9',
    before: "{\n  \"version\": 1,\n  \"good\": {\n    \"friend\": [\n      \"Hôm nay, hãy thử chủ động rủ người bạn này đi uống cà phê.\",\n      \"Hôm nay, hai bạn có thể trò chuyện khá thoải mái.\"\n    ],\n    \"partner\": [\n      \"Một lời bày tỏ tình cảm hôm nay có thể giúp người ấy hiểu lòng bạn.\",\n      \"Hãy thử đề nghị gặp nhau hôm nay.\"\n    ],\n    \"work\": [\n      \"Trước cuộc họp, hãy ghi lại những điều cần xác nhận với đồng nghiệp này.\",\n      \"Hôm nay có thể thuận tiện để đề nghị cùng làm một việc.\"\n    ],\n    \"group\": [\n      \"Ngồi cạnh người này trong buổi tụ họp hôm nay có thể khá vui.\",\n      \"Hôm nay, bạn và người này có thể phối hợp khá tốt khi cùng đội.\"\n    ]\n  },\n  \"mid\": {\n    \"friend\": [\n      \"Hôm nay, bạn có thể chỉ hỏi thăm đôi câu.\",\n      \"Một tin nhắn ngắn hôm nay cũng đủ để hỏi thăm nhau.\"\n    ],\n    \"partner\": [\n      \"Nếu khó trò chuyện lâu, hãy gửi một lời hỏi thăm ngắn.\",\n      \"Hôm nay, hãy nhẹ nhàng nói ra sự quan tâm của mình.\"\n    ],\n    \"work\": [\n      \"Hãy trao đổi ngắn gọn, rõ ràng những thông tin cần cho công việc.\",\n      \"Hôm nay, một tin nhắn ngắn để xác nhận công việc là phù hợp.\"\n    ],\n    \"group\": [\n      \"Hôm nay, gặp nhau một lát cũng được.\",\n      \"Một buổi gặp ngắn hôm nay có thể vừa sức với mọi người.\"\n    ]\n  },\n  \"caution\": {\n    \"friend\": [\n      \"Nếu hôm nay bận, hãy cùng chọn một lúc khác để trò chuyện.\",\n      \"Nếu hôm nay khó sắp xếp thời gian chung, hai bạn có thể hẹn ngày mai.\"\n    ],\n    \"partner\": [\n      \"Nếu hôm nay khó bày tỏ, bạn có thể đợi đến ngày mai để nói chuyện bình tĩnh hơn.\",\n      \"Nếu hôm nay khác ý nhau, hãy dành thêm thời gian rồi trao đổi.\"\n    ],\n    \"work\": [\n      \"Thay vì nhắn tin hôm nay, bạn có thể hẹn nói chuyện trực tiếp vào ngày mai.\",\n      \"Nếu hôm nay phối hợp chưa thuận tiện, hãy xem ngày mai có phù hợp hơn không.\"\n    ],\n    \"group\": [\n      \"Nếu hôm nay khó tụ họp đông người, hãy cân nhắc hẹn vào ngày mai.\",\n      \"Nếu hôm nay chưa sắp xếp được với nhau, có thể để lần gặp sau.\"\n    ]\n  }\n}\n" },
];
export const viPackVersions = {
  path: 'content/vi/_versions.json',
  pairs: [['"daily-people": 2,', '"daily-people": 3,']],
};

export function beforeViDailyPeople(file, source) {
  source = beforeViNight(file, source);
  const pack = viPacks.find(p => p.path === file);
  if (pack) {
    if (source === pack.before) return source;
    assert.equal(hash(source), pack.afterSha256, '0502 registered vi pack: ' + file);
    return pack.before;
  }
  if (file === viPackVersions.path) {
    for (const [old, next] of viPackVersions.pairs) {
      if (source.includes(old)) continue;
      assert.equal(source.split(next).length, 2, '0502 registered vi pack version');
      source = source.replace(next, () => old);
    }
  }
  return source;
}
