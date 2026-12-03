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
  return review.subscribe(({ status, request, result, code, note }) => {
    container.replaceChildren();
    if (status === 'idle') return;
    if (status === 'preparing') {
      container.append(element('p', 'Đang bổ sung nội dung ảnh trước khi duyệt…'));
      return;
    }
    if (status === 'loading') {
      container.append(element('p', 'ScaMo AI đang phân tích hội thoại…'));
      return;
    }
    if (status === 'preview') {
      container.append(element('h2', 'Duyệt nội dung gửi đi'), element('p', 'Chỉ các tin nhắn bên dưới sẽ được gửi khi bạn đồng ý.'));
      if (note) container.append(element('p', note));
      const list = element('ol');
      for (const turn of request.turns) {
        list.append(element('li', (turn.role === 'incoming' ? 'Người kia: ' : 'Bạn: ') + turn.text));
      }
      const consent = element('label'); consent.className = 'consent';
      const checkbox = document.createElement('input'); checkbox.type = 'checkbox';
      consent.append(checkbox, element('span', 'Gửi đoạn hội thoại đến ScaMo AI.'));
      const approve = button('Đồng ý gửi', () => { if (checkbox.checked) review.approve(); });
      approve.disabled = true;
      checkbox.addEventListener('change', () => { approve.disabled = !checkbox.checked; });
      const actions = element('div'); actions.className = 'review-actions';
      actions.append(approve, button('Không gửi', () => review.dismiss()));
      container.append(list, consent, actions);
      return;
    }
    if (status === 'unavailable') {
      const errors = {
        context_unavailable: 'Chưa lấy được ngữ cảnh hội thoại. Bật lại theo dõi rồi thử lại.',
        not_configured: 'Bản tiện ích chưa có địa chỉ dịch vụ. Hãy cập nhật bản mới.',
        rate_limited: 'Bạn đã đạt giới hạn lượt kiểm tra. Hãy đợi một phút rồi thử lại.',
        request_timeout: 'Phản hồi mất quá lâu. Bạn có thể duyệt và gửi lại.',
        network_error: 'Không truy cập được dịch vụ. Kiểm tra mạng và quyền truy cập của tiện ích.',
        origin_not_allowed: 'Nguồn truy cập chưa được dịch vụ chấp nhận. Hãy cập nhật tiện ích.',
        consent_required: 'Cần đồng ý gửi nội dung đến ScaMo AI trước khi đánh giá.',
        invalid_request: 'Nội dung gửi chưa hợp lệ. Hãy xóa và chọn lại hội thoại.',
        invalid_assessment: 'Phản hồi chưa đủ hợp lệ để hiển thị kết luận. Bạn có thể thử lại.',
        provider_auth_error: 'Dịch vụ cần kiểm tra lại kết nối ScaMo AI. Vui lòng thử lại sau.',
        provider_balance: 'Dịch vụ ScaMo AI đã hết hạn mức. Vui lòng thử lại sau.',
        extension_unavailable: 'Tiện ích mất kết nối nền. Tải lại trang Zalo và mở lại ScaMo.'
      };
      container.append(element('p', errors[code] || 'Dịch vụ đánh giá tạm thời chưa khả dụng. Bạn có thể thử lại.'),
        button('Thử lại', () => review.preview()));
    }
    if (status === 'result') {
      const messages = {
        possible_risk: 'Có dấu hiệu rủi ro',
        no_relevant_risk_found: 'Chưa thấy dấu hiệu nguy hiểm',
        insufficient_evidence: 'Cần thêm thông tin'
      };
      const risk = element('div'); risk.className = 'risk-status risk-' + result.verdict;
      risk.append(element('p', 'Kết quả phân tích'), element('h2', messages[result.verdict]));
      if (result.verdict === 'no_relevant_risk_found') risk.append(element('p', 'Chưa thấy dấu hiệu thao túng liên quan đến MoMo trong nội dung này. Đây không phải bảo đảm an toàn; hãy xác minh người nhận trước khi chuyển tiền.'));
      container.append(risk);
      if (result.verdict === 'insufficient_evidence') {
        container.append(element('p', 'Nội dung đã gửi chưa đủ để kết luận có thao túng gắn với giao dịch MoMo.'));
        if (result.action === 'none' || !result.actionEvidenceIds.length) container.append(element('p', 'Phản hồi chưa xác định được yêu cầu giao dịch MoMo trong nội dung đã gửi.'));
        if (result.tactic === 'none' || !result.tacticEvidenceIds.length) container.append(element('p', 'Phản hồi chưa xác định được bằng chứng gây áp lực hoặc lừa dối trong nội dung đã gửi.'));
        container.append(element('p', 'Đây không phải xác nhận an toàn. Hãy hiện trọn ảnh/QR và các tin nhắn liên quan, rồi đánh giá lại trước khi chuyển tiền.'));
      }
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
    container.append(button('Đã hiểu', () => review.dismiss()));
  });
}
