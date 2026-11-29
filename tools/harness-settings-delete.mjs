import assert from 'node:assert/strict';

// RC40 DELETE: 행은 편집 슬롯 대신 확인창을 연다. 진입 전·확인 중·취소 뒤 모두 잠근다.
export async function walkSettingsDelete(page) {
  const row = page.locator('[data-row="delete"]');
  const slot = page.locator('[data-slot="delete"]');
  const dialog = page.locator('.feedback-dialog--delete[role="dialog"]');
  const emptyHiddenSlot = async (phase) => {
    assert.equal(await slot.count(), 1, `${phase}: 삭제 슬롯 자리 1개`);
    assert.equal(await slot.innerHTML(), '', `${phase}: 삭제 슬롯 내용 0`);
    assert.equal(await slot.getAttribute('hidden'), '', `${phase}: hidden 유지`);
    assert.equal(await slot.getAttribute('data-built'), null, `${phase}: 편집기 생성 0`);
    assert.equal(await slot.isVisible(), false, `${phase}: 삭제 슬롯 비표시`);
    assert.equal(await slot.boundingBox(), null, `${phase}: 삭제 슬롯 표시 영역 0`);
    assert.equal(await row.getAttribute('aria-expanded'), 'false', `${phase}: 행 접힘 유지`);
  };
  await emptyHiddenSlot('진입 전');
  assert.equal(await page.locator('[role="dialog"]').count(), 0, '진입 전 확인창 0');
  await row.click();
  await dialog.waitFor({ state: 'visible' });
  assert.equal(await page.locator('[role="dialog"]').count(), 1, '행 한 번 → 삭제 확인창 1개');
  await emptyHiddenSlot('확인 중');
  const outerHTML = await slot.evaluate(s => s.outerHTML);
  assert.equal(await dialog.locator('.feedback-dialog__confirm').count(), 1, '확정 버튼 1개');
  await dialog.locator('.feedback-dialog__cancel').click();
  await dialog.waitFor({ state: 'detached' });
  await emptyHiddenSlot('취소 뒤');
  assert.equal(await row.evaluate(e => e === document.activeElement), true, '삭제 행 초점 복원');
  return outerHTML;
}
