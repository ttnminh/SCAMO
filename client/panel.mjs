export function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

export function button(text, action) {
  const node = element('button', text);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}

export function mountReview(container, review) {
  container.setAttribute('aria-live', 'polite');
  return review.subscribe(({ status, request, result }) => {
    container.replaceChildren();
    if (status === 'idle') return;
    if (status === 'loading') {
      container.append(element('p', 'Đang đánh giá nội dung bạn đã duyệt…'));
      return;
    }
    if (status === 'preview') {
      container.append(element('h2', 'Duyệt nội dung gửi đi'), element('p', 'Chỉ các tin nhắn bên dưới sẽ được gửi khi bạn đồng ý.'));
      const list = element('ol');
      for (const turn of request.turns) {
        list.append(element('li', (turn.role === 'incoming' ? 'Người kia: ' : 'Bạn: ') + turn.text));
      }
      container.append(list, button('Đồng ý gửi', () => review.approve()), button('Từ chối', () => review.dismiss()));
      return;
    }
    if (status === 'unavailable') container.append(element('p', 'Dịch vụ đánh giá hiện không khả dụng.'));
    if (status === 'result') {
      const messages = {
        possible_risk: 'Có dấu hiệu thao túng liên quan đến MoMo',
        no_relevant_risk_found: 'Chưa tìm thấy dấu hiệu rủi ro liên quan đến MoMo',
        insufficient_evidence: 'Chưa đủ thông tin để đánh giá'
      };
      container.append(element('h2', messages[result.verdict]));
      if (result.verdict === 'possible_risk') {
        container.append(element('p', 'Tạm dừng giao dịch và xác minh qua kênh chính thức của MoMo.'));
        for (const [label, ids] of [['Yêu cầu giao dịch', result.actionEvidenceIds], ['Dấu hiệu gây áp lực', result.tacticEvidenceIds]]) {
          container.append(element('h3', label));
          const list = element('ul');
          for (const turn of request.turns.filter(turn => ids.includes(turn.id))) list.append(element('li', turn.text));
          container.append(list);
        }
      }
    }
    container.append(button('Đóng', () => review.dismiss()));
  });
}
