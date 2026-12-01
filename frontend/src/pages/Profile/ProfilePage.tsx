import { useRef } from "react";
import { toast } from "react-toastify";
import { useAuthStore } from "../../stores/auth.store";
import { updateProfile } from "../../services/auth.service";
import { getErrorMessage } from "../../modules/error.module";
import Button from "../../components/button/Button";
import InputHolder from "../../components/input/InputHolder";
import { FaSave } from "react-icons/fa";
import Section from "../../components/section/Section";

const ProfilePage = () => {
  const user = useAuthStore((s) => s.user);

  const nameRef = useRef<HTMLInputElement>(null);
  const currentPasswordRef = useRef<HTMLInputElement>(null);
  const newPasswordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  const handleNameUpdate = async () => {
    const name = nameRef.current?.value?.trim();
    if (!name) {
      toast.warn("A név nem lehet üres!");
      return;
    }

    try {
      await updateProfile({ name });
      toast.success("Név sikeresen módosítva!");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handlePasswordUpdate = async () => {
    const currentPassword = currentPasswordRef.current?.value;
    const newPassword = newPasswordRef.current?.value;
    const confirmPassword = confirmPasswordRef.current?.value;

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.warn("Kérlek töltsd ki az összes jelszó mezőt!");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.warn("Az új jelszavak nem egyeznek!");
      return;
    }

    try {
      await updateProfile({ currentPassword, newPassword });
      currentPasswordRef.current!.value = "";
      newPasswordRef.current!.value = "";
      confirmPasswordRef.current!.value = "";
      toast.success("Jelszó sikeresen módosítva!");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="page">
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--content-padding)",
          maxWidth: "480px",
          margin: "0 auto",
        }}
      >
        <Section sectionTitle="Névmódosítás">
          <InputHolder text="Teljes név">
            <input type="text" ref={nameRef} defaultValue={user?.name} />
          </InputHolder>
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: "var(--input-padding)",
            }}
          >
            <Button
              icon={<FaSave />}
              onClick={handleNameUpdate}
              style={{ width: "auto" }}
            >
              Mentés
            </Button>
          </div>
        </Section>

        <Section sectionTitle="Jelszó módosítás">
          <InputHolder text="Jelenlegi jelszó">
            <input
              type="password"
              ref={currentPasswordRef}
              placeholder="••••••••"
            />
          </InputHolder>
          <InputHolder text="Új jelszó">
            <input
              type="password"
              ref={newPasswordRef}
              placeholder="••••••••"
            />
          </InputHolder>
          <InputHolder text="Új jelszó megerősítése">
            <input
              type="password"
              ref={confirmPasswordRef}
              placeholder="••••••••"
            />
          </InputHolder>
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: "var(--input-padding)",
            }}
          >
            <Button
              icon={<FaSave />}
              onClick={handlePasswordUpdate}
              style={{ width: "auto" }}
            >
              Mentés
            </Button>
          </div>
        </Section>
      </div>
    </div>
  );
};

export default ProfilePage;
