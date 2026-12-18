import { BadgeCase } from '../components/Badges';

// 업적 배지를 모아 보는 화면
export default function Achievements() {
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">꾸준함이 쌓인 기록</p>
          <h1>업적</h1>
        </div>
      </div>

      <BadgeCase />
    </div>
  );
}
