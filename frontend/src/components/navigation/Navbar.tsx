import NavItem from "./NavItem";
import { FaBook, FaHome, FaUser } from "react-icons/fa";
import { MdOutlineLogin } from "react-icons/md";
import { BiSolidCategory } from "react-icons/bi";
import { FaShieldHalved } from "react-icons/fa6";
import { useNavigate } from "react-router";
import { logout } from "../../services/auth.service";

const Navbar = () => {
  const navigate = useNavigate();

  return (
    <nav>
      <div className="nav-brand">
        <div className="monogram nav-brand-icon">
          <FaShieldHalved />
        </div>
        <span className="nav-brand-text">TestForge</span>
      </div>

      <div className="nav-section-label">Navigáció</div>
      <div className="nav-items">
        <NavItem title="Főoldal" link="/" icon={<FaHome />} />
        <NavItem
          title="Kategóriák"
          link="/categories"
          icon={<BiSolidCategory />}
        />
        <NavItem title="Tesztek" link="/tests" icon={<FaBook />} />
      </div>

      <div className="nav-divider" />

      <div className="nav-section-label">Fiók</div>
      <NavItem title="Profil" link="/profile" icon={<FaUser />} />
      <NavItem
        title="Kijelentkezés"
        icon={<MdOutlineLogin />}
        onClick={async () => {
          await logout();
          navigate("/auth/login");
        }}
      />
    </nav>
  );
};

export default Navbar;
