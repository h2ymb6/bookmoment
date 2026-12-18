// 프로필 사진이 없으면 이름 첫 글자(또는 책 아이콘)로 대신한다
export default function Avatar({ profile, size = 32, className = '' }) {
  const initial = profile?.name?.trim()?.[0];
  return (
    <span className={`avatar ${className}`} style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {profile?.photo ? <img src={profile.photo} alt="" /> : initial ? initial.toUpperCase() : '📖'}
    </span>
  );
}
