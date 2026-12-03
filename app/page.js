'use client';

import { useEffect, useRef } from 'react';
import model from '../artifacts/screening-model.json';
import replay from '../data/public-replay.json';
import { assessAt, Review } from '../client/review.mjs';
import { mountEditor } from '../client/editor.mjs';

export default function Page() {
  const editor = useRef(null);
  useEffect(() => mountEditor(editor.current, new Review(model, (body, signal) => assessAt('/assess', body, signal)), replay.fixtures), []);
  return <main>
    <header>
      <p>ScaMo</p>
      <h1>Đánh giá hội thoại</h1>
      <p>Nhập tin nhắn theo thứ tự để kiểm tra dấu hiệu gây áp lực khi sử dụng MoMo.</p>
    </header>
    <div ref={editor} />
  </main>;
}
