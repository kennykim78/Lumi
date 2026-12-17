import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const hash = s => createHash('sha256').update(s).digest('hex');
/** 0503 reworded currency and stiff sentences in the vi fortune pack. Older locks see the old bytes. */
export const viFortuneFix = {
  path: "content/vi/fortune.json",
  beforeSha256: '779446a23c0679098c7d02c4e13a8de5352dc08e62c72c7eb6be1012d13545ef',
  afterSha256: 'c7ee735d7c2f42d82188c4b3a29b6012990ce2dda197e450c9e0ed5fe15b5854',
  version: { path: 'content/vi/_versions.json', before: '"fortune": 2,', after: '"fortune": 3,' },
  pairs: [
  [
    "Với khoản từ 10.000 won trở xuống",
    "Với khoản từ vài chục nghìn đồng trở xuống",
    1
  ],
  [
    "Khoản tốn tiền ngoài dự tính hôm nay có thể là vài trăm won lặp lại nhiều lần.",
    "Khoản chi ngoài dự tính hôm nay có thể chỉ vài nghìn đồng nhưng lặp lại nhiều lần.",
    1
  ],
  [
    "Phần diễn giải theo con số cá nhân gợi ý chú ý giới hạn của mình.",
    "Con số của bạn nhắc bạn biết giới hạn của mình.",
    1
  ],
  [
    "Phần diễn giải theo con số cá nhân gợi ý",
    "Con số của bạn gợi ý",
    13
  ],
  [
    "Mọi việc của bạn có thể khá ổn. Nếu không có khoản cần chi gấp, hãy cân nhắc tạm chưa dùng thêm tiền.",
    "Tài chính của bạn khá ổn. Nếu không có khoản gì gấp, hãy tạm hoãn chi thêm.",
    1
  ],
  [
    "Mười phút ngay sau bữa trưa có thể ảnh hưởng đến cảm giác cơ thể của bạn hôm nay. Bạn có thể chú ý đến việc tiêu hóa ngay sau bữa ăn.",
    "Mười phút sau bữa trưa có thể ảnh hưởng đến việc bạn thấy dễ chịu đến đâu hôm nay. Hãy để ý đến tiêu hóa sau bữa ăn.",
    1
  ],
  [
    "Kết quả đáng kể nhất của bạn hôm nay có thể đến từ việc đã để lâu. Xem lại việc tồn đọng có thể hữu ích.",
    "Thành quả lớn nhất hôm nay có thể đến từ một việc bạn đã để lâu. Hãy xem lại những việc còn tồn đọng.",
    1
  ],
  [
    "Lời nói ngay trước khi kết thúc cuộc gọi có thể khiến bạn nhớ lâu hôm nay.",
    "Hôm nay, câu nói cuối trước khi cúp máy có thể đọng lại rất lâu.",
    1
  ],
  [
    "Bạn có thể cảm thấy có sức khá đều.",
    "Thể lực của bạn có thể khá ổn định.",
    1
  ]
],
};

export function beforeViFortuneFix(file, source) {
  if (file === viFortuneFix.path) {
    if (hash(source) === viFortuneFix.beforeSha256) return source;
    assert.equal(hash(source), viFortuneFix.afterSha256, '0503 registered vi fortune pack');
    for (const [old, next, n] of [...viFortuneFix.pairs].reverse()) {
      assert.equal(source.split(next).length - 1, n, '0503 occurrence count: ' + next);
      source = source.split(next).join(old);
    }
    assert.equal(hash(source), viFortuneFix.beforeSha256, '0503 restores the 0498 bytes');
    return source;
  }
  if (file === viFortuneFix.version.path) {
    const { before, after } = viFortuneFix.version;
    if (source.includes(before)) return source;
    assert.equal(source.split(after).length, 2, '0503 registered vi fortune version');
    return source.replace(after, () => before);
  }
  return source;
}
