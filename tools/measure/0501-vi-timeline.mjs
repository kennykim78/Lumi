import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const hash = s => createHash('sha256').update(s).digest('hex');
/** The vi timeline pack had 3 lines per list until 0501. Older locks see the old bytes. */
export const viPacks = [
  { path: 'content/vi/timeline.json', afterSha256: 'a7f5813751e464daf56a4835e1d7122b08ba8516ab3c4ed750b765a731cb224d',
    before: "{\n  \"morning\": {\n    \"good\": [\n      \"Buổi sáng có thể khá dễ chịu. Khi thấy sẵn sàng, hãy thử làm việc quan trọng trước.\",\n      \"Nếu thức dậy thấy nhẹ nhõm, hãy thử bắt đầu việc đầu tiên bạn đã hoãn lại.\",\n      \"Buổi sáng có thể giúp bạn thấy hào hứng hơn. Hãy nghĩ trước về điều muốn làm hôm nay.\"\n    ],\n    \"mid\": [\n      \"Buổi sáng có vẻ yên tĩnh. Hãy cứ từ tốn làm theo thứ tự quen thuộc.\",\n      \"Buổi sáng bình thường cũng có thể dễ chịu. Hãy chọn một việc sẽ làm hôm nay.\",\n      \"Nếu thức dậy như thường lệ, bạn có thể tiếp tục nếp sinh hoạt buổi sáng để thấy ổn định hơn.\"\n    ],\n    \"caution\": [\n      \"Nếu thấy bận tâm ngay từ sáng, hãy thử bắt đầu ngày mới chậm hơn một chút.\",\n      \"Nếu lúc bắt đầu chưa thuận lợi, hãy dành thêm thời gian thay vì vội vàng.\",\n      \"Nếu buổi sáng chưa thấy sẵn sàng, hãy cân nhắc chuyển việc nặng sang buổi chiều.\"\n    ]\n  },\n  \"afternoon\": {\n    \"good\": [\n      \"Buổi chiều có thể dễ tập trung hơn. Hãy thử làm một việc khó vào lúc này.\",\n      \"Buổi chiều có thể thuận tiện để trao đổi với mọi người. Hãy liên lạc về những việc cần thiết hôm nay.\",\n      \"Buổi chiều, hãy lần lượt làm tiếp những việc đã bắt đầu. Phần nào có thể hoàn tất thì làm xong trước.\"\n    ],\n    \"mid\": [\n      \"Buổi chiều có vẻ khá bình thường. Hãy thử sắp xếp lại từng việc đang làm.\",\n      \"Nếu đang tập trung được, hãy chú ý làm đúng thay vì làm nhanh.\",\n      \"Một buổi chiều ít việc bất ngờ có thể phù hợp để hoàn tất một việc nhỏ.\"\n    ],\n    \"caution\": [\n      \"Nếu trao đổi chưa rõ vào buổi chiều, hãy xác nhận lại việc quan trọng bằng tin nhắn hoặc văn bản.\",\n      \"Nếu buổi chiều dễ mất tập trung, hãy chọn một việc ưu tiên để làm.\",\n      \"Nếu bắt đầu thấy mệt vào buổi chiều, hãy nghỉ ngắn rồi làm tiếp.\"\n    ]\n  },\n  \"evening\": {\n    \"good\": [\n      \"Buổi tối, hãy dành thời gian kết thúc công việc trong ngày. Thử nhớ lại một việc mình đã làm tốt.\",\n      \"Buổi tối, hãy hỏi thăm một người thân thiết. Bạn có thể hỏi hôm nay người ấy thế nào.\",\n      \"Nếu buổi tối thấy thoải mái, hãy thử hẹn lại cuộc gặp đã hoãn.\"\n    ],\n    \"mid\": [\n      \"Buổi tối có vẻ yên tĩnh. Hãy nhẹ nhàng thu xếp những việc đang làm.\",\n      \"Một buổi tối bình thường cũng là dịp để hỏi thăm người quen.\",\n      \"Nếu buổi tối không có gì gấp, chỉ cần hoàn tất việc trong ngày là đủ.\"\n    ],\n    \"caution\": [\n      \"Nếu buổi tối thấy cảm xúc ảnh hưởng nhiều, hãy cân nhắc để chuyện quan trọng đến ngày mai.\",\n      \"Nếu dễ buồn vì một lời nhỏ, hãy nghỉ một chút trước khi trả lời.\",\n      \"Nếu mệt đến mức giọng nói thiếu nhẹ nhàng, tối nay hãy thử lắng nghe nhiều hơn.\"\n    ]\n  },\n  \"night\": {\n    \"good\": [\n      \"Đêm nay, hãy dành thời gian nghỉ ngơi thoải mái. Bạn có thể tạm dừng nghĩ về công việc trong ngày.\",\n      \"Khi đêm xuống và thấy bình tĩnh hơn, hãy nhớ lại một điều đáng biết ơn hôm nay.\",\n      \"Nếu ban đêm suy nghĩ rõ ràng hơn, hãy yên tĩnh xem ngày mai muốn làm gì.\"\n    ],\n    \"mid\": [\n      \"Đêm nay, bạn có thể kết thúc công việc sớm và nghỉ ngơi.\",\n      \"Một đêm yên tĩnh có thể chỉ cần một cốc nước ấm để thư giãn.\",\n      \"Đêm nay, hãy thử dọn chỗ ngủ gọn gàng để nghỉ ngơi và chuẩn bị cho ngày mai.\"\n    ],\n    \"caution\": [\n      \"Nếu ban đêm nghĩ ngợi nhiều, hãy để những điều băn khoăn đến sáng mai rồi xem lại.\",\n      \"Nếu trước khi ngủ còn bồn chồn, hãy thử ngừng xem màn hình và nghỉ ngơi.\",\n      \"Nếu đến tối muộn vẫn còn mệt, hôm nay bạn có thể đi ngủ sớm hơn.\"\n    ]\n  }\n}\n" },
];
export const viPackVersions = {
  path: 'content/vi/_versions.json',
  pairs: [['"timeline": 2,', '"timeline": 3,']],
};

export function beforeViTimeline(file, source) {
  const pack = viPacks.find(p => p.path === file);
  if (pack) {
    if (source === pack.before) return source;
    assert.equal(hash(source), pack.afterSha256, '0501 registered vi pack: ' + file);
    return pack.before;
  }
  if (file === viPackVersions.path) {
    for (const [old, next] of viPackVersions.pairs) {
      if (source.includes(old)) continue;
      assert.equal(source.split(next).length, 2, '0501 registered vi pack version');
      source = source.replace(next, () => old);
    }
  }
  return source;
}
