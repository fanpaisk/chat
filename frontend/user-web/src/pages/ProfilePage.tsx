import { useEffect, useState } from "react";

import http from "../api/http";
import UserShell from "../components/UserShell";
import { getStoredAuth, updateStoredUser } from "../utils/storage";

type UserProfile = {
  id: number;
  username: string;
  role: string;
  accountStatus: string;
  nickname: string | null;
  avatarUrl: string | null;
  memberExpireAt: string | null;
  isMember: boolean;
  createdAt: string;
  updatedAt: string;
};

type MemberStatus = {
  userId: number;
  role: string;
  memberExpireAt: string | null;
  isMember: boolean;
};

export default function ProfilePage() {
  const auth = getStoredAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [memberStatus, setMemberStatus] = useState<MemberStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      setLoading(true);
      setError("");
      try {
        const [profileResponse, memberResponse] = await Promise.all([
          http.get("/users/me"),
          http.get("/users/member-status"),
        ]);
        setProfile(profileResponse.data);
        setMemberStatus(memberResponse.data);
        updateStoredUser({
          ...auth!.user,
          username: profileResponse.data.username,
          role: profileResponse.data.role,
          accountStatus: profileResponse.data.accountStatus,
          memberExpireAt: profileResponse.data.memberExpireAt,
          isMember: memberResponse.data.isMember,
          nickname: profileResponse.data.nickname,
          avatarUrl: profileResponse.data.avatarUrl,
        });
      } catch (requestError: any) {
        setError(requestError?.response?.data?.message ?? "加载个人信息失败");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  return (
    <UserShell title="个人中心" description="展示当前用户的角色、会员状态和基础资料。">
      {loading ? <div className="panel-card">正在加载个人信息...</div> : null}
      {error ? <div className="error-box">{error}</div> : null}
      {!loading && profile ? (
        <div className="info-grid">
          <div className="info-item">
            <span>用户名</span>
            <strong>{profile.username}</strong>
          </div>
          <div className="info-item">
            <span>账号角色</span>
            <strong>{profile.role}</strong>
          </div>
          <div className="info-item">
            <span>账号状态</span>
            <strong>{profile.accountStatus}</strong>
          </div>
          <div className="info-item">
            <span>会员状态</span>
            <strong>{memberStatus?.isMember ? "已开通" : "未开通"}</strong>
          </div>
          <div className="info-item">
            <span>会员到期</span>
            <strong>{memberStatus?.memberExpireAt ?? "未开通"}</strong>
          </div>
          <div className="info-item">
            <span>注册后资料更新时间</span>
            <strong>{profile.updatedAt}</strong>
          </div>
        </div>
      ) : null}
    </UserShell>
  );
}