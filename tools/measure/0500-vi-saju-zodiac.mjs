import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const hash = s => createHash('sha256').update(s).digest('hex');
/** The vi saju and zodiac packs had one line per list until 0500. Older locks see the old bytes. */
export const viPacks = [
  { path: 'content/vi/saju.json', afterSha256: '76a858900c920f495ff372a72448a46b1312ccb693da353065b4dab6022b73d9',
    before: "{\n  \"version\": 1,\n  \"dominant\": {\n    \"wood\": [\n      \"Trong phần luận tứ trụ, hành Mộc chiếm tỷ lệ cao. Điều này được diễn giải là thiên về chủ động thực hiện và mong muốn phát triển.\"\n    ],\n    \"fire\": [\n      \"Trong phần luận tứ trụ, hành Hỏa chiếm tỷ lệ cao. Điều này được diễn giải là thiên về nhiệt tình, biết bày tỏ và giúp mọi người vui vẻ.\"\n    ],\n    \"earth\": [\n      \"Trong phần luận tứ trụ, hành Thổ chiếm tỷ lệ cao. Điều này được diễn giải là thiên về sự vững vàng, ổn định và quan tâm đến người khác.\"\n    ],\n    \"metal\": [\n      \"Trong phần luận tứ trụ, hành Kim chiếm tỷ lệ cao. Điều này được diễn giải là thiên về quyết đoán, có nguyên tắc rõ ràng và hoàn tất việc cẩn thận.\"\n    ],\n    \"water\": [\n      \"Trong phần luận tứ trụ, hành Thủy chiếm tỷ lệ cao. Điều này được diễn giải là thiên về linh hoạt, suy nghĩ kỹ và hiểu tình huống.\"\n    ]\n  },\n  \"lacking\": {\n    \"wood\": [\n      \"Trong phần luận tứ trụ, hành Mộc chiếm tỷ lệ thấp. Bạn có thể thử chủ động bắt đầu một việc mới.\"\n    ],\n    \"fire\": [\n      \"Trong phần luận tứ trụ, hành Hỏa chiếm tỷ lệ thấp. Bạn có thể thử bày tỏ cảm xúc và làm điều khiến mình hào hứng hơn.\"\n    ],\n    \"earth\": [\n      \"Trong phần luận tứ trụ, hành Thổ chiếm tỷ lệ thấp. Giữ nếp sinh hoạt và dành thời gian nghỉ có thể giúp bạn ổn định hơn.\"\n    ],\n    \"metal\": [\n      \"Trong phần luận tứ trụ, hành Kim chiếm tỷ lệ thấp. Bạn có thể thử tạo thói quen sắp xếp và hoàn tất từng việc.\"\n    ],\n    \"water\": [\n      \"Trong phần luận tứ trụ, hành Thủy chiếm tỷ lệ thấp. Hãy thử nghỉ một chút và cân nhắc cách làm linh hoạt hơn.\"\n    ]\n  }\n}\n" },
  { path: 'content/vi/zodiac.json', afterSha256: 'c8a1358f569a6326ec2f0058dd8fe1133e74037fc2b105b1c9ce17af82d55851',
    before: "{\n  \"version\": 1,\n  \"animals\": {\n    \"0\": [\n      \"Hôm nay, sự nhanh trí có thể hữu ích. Nhận ra điều cần quyết định sớm có thể giúp bạn tận dụng cơ hội.\"\n    ],\n    \"1\": [\n      \"Sự chăm chỉ đều đặn hôm nay có thể giúp người khác thêm tin tưởng bạn.\"\n    ],\n    \"2\": [\n      \"Hôm nay, hãy thử mạnh dạn làm trước. Chủ động có thể giúp tìm ra cách thực hiện.\"\n    ],\n    \"3\": [\n      \"Hôm nay, cách cư xử nhẹ nhàng có thể giúp bạn dễ gần gũi với mọi người.\"\n    ],\n    \"4\": [\n      \"Hôm nay, bạn có thể được chú ý hơn. Hãy thử nói ra điều mình mong muốn.\"\n    ],\n    \"5\": [\n      \"Hôm nay, hãy chú ý đến cảm nhận của mình khi cân nhắc mọi việc.\"\n    ],\n    \"6\": [\n      \"Hôm nay, bạn có thể thấy nhiều hứng thú hoạt động hơn. Vận động nhẹ có thể giúp tinh thần thoải mái.\"\n    ],\n    \"7\": [\n      \"Hôm nay, cảm xúc có thể phong phú hơn. Hãy dành thời gian thưởng thức điều bạn thấy đẹp.\"\n    ],\n    \"8\": [\n      \"Hôm nay, một ý tưởng nhanh trí có thể giúp ích cho bạn.\"\n    ],\n    \"9\": [\n      \"Hôm nay, kế hoạch có thể tiến triển khá thuận lợi. Chuẩn bị kỹ có thể giúp bạn thực hiện tốt hơn.\"\n    ],\n    \"10\": [\n      \"Hôm nay, giữ lời hứa có thể giúp xây dựng sự tin tưởng. Sự chân thành giúp chăm sóc mối quan hệ.\"\n    ],\n    \"11\": [\n      \"Hôm nay, giữ tinh thần thoải mái có thể giúp bạn nhận ra những điều dễ chịu quanh mình.\"\n    ]\n  }\n}\n" },
];
export const viPackVersions = {
  path: 'content/vi/_versions.json',
  pairs: [['"saju": 2,', '"saju": 3,'], ['"zodiac": 2,', '"zodiac": 3,']],
};

export function beforeViSajuZodiac(file, source) {
  const pack = viPacks.find(p => p.path === file);
  if (pack) {
    if (source === pack.before) return source;
    assert.equal(hash(source), pack.afterSha256, '0500 registered vi pack: ' + file);
    return pack.before;
  }
  if (file === viPackVersions.path) {
    for (const [before, after] of viPackVersions.pairs) {
      if (source.includes(before)) continue;
      assert.equal(source.split(after).length, 2, '0500 registered vi pack version');
      source = source.replace(after, () => before);
    }
  }
  return source;
}
