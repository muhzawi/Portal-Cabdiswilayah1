import { Icon as IconifyIcon } from "@iconify/react";
import add from "@iconify-icons/material-symbols/add";
import addCircle from "@iconify-icons/material-symbols/add-circle";
import adminPanelSettings from "@iconify-icons/material-symbols/admin-panel-settings";
import apps from "@iconify-icons/material-symbols/apps";
import arrowBack from "@iconify-icons/material-symbols/arrow-back";
import arrowForward from "@iconify-icons/material-symbols/arrow-forward";
import assignment from "@iconify-icons/material-symbols/assignment";
import autoAwesome from "@iconify-icons/material-symbols/auto-awesome";
import checkCircle from "@iconify-icons/material-symbols/check-circle";
import chevronDown from "@iconify-icons/material-symbols/expand-more";
import chevronLeft from "@iconify-icons/material-symbols/chevron-left";
import chevronRight from "@iconify-icons/material-symbols/chevron-right";
import close from "@iconify-icons/material-symbols/close";
import deleteIcon from "@iconify-icons/material-symbols/delete";
import description from "@iconify-icons/material-symbols/description";
import download from "@iconify-icons/material-symbols/download";
import edit from "@iconify-icons/material-symbols/edit";
import error from "@iconify-icons/material-symbols/error";
import fileSpreadsheet from "@iconify-icons/material-symbols/table-chart";
import globe from "@iconify-icons/material-symbols/public";
import groups from "@iconify-icons/material-symbols/groups";
import heartFilled from "@iconify-icons/material-symbols/favorite";
import heartOutline from "@iconify-icons/material-symbols/favorite-outline";
import home from "@iconify-icons/material-symbols/home";
import howToReg from "@iconify-icons/material-symbols/how-to-reg";
import info from "@iconify-icons/material-symbols/info";
import key from "@iconify-icons/material-symbols/key";
import locationOn from "@iconify-icons/material-symbols/location-on";
import logout from "@iconify-icons/material-symbols/logout";
import mail from "@iconify-icons/material-symbols/mail";
import menu from "@iconify-icons/material-symbols/menu";
import menuBook from "@iconify-icons/material-symbols/menu-book";
import monitoring from "@iconify-icons/material-symbols/monitoring";
import northEast from "@iconify-icons/material-symbols/north-east";
import notifications from "@iconify-icons/material-symbols/notifications";
import openInNew from "@iconify-icons/material-symbols/open-in-new";
import progressActivity from "@iconify-icons/material-symbols/progress-activity";
import save from "@iconify-icons/material-symbols/save";
import schedule from "@iconify-icons/material-symbols/schedule";
import school from "@iconify-icons/material-symbols/school";
import search from "@iconify-icons/material-symbols/search";
import settings from "@iconify-icons/material-symbols/settings";
import star from "@iconify-icons/material-symbols/star";
import starOutline from "@iconify-icons/material-symbols/star-outline";
import upload from "@iconify-icons/material-symbols/upload";
import userCircle from "@iconify-icons/material-symbols/account-circle";
import verifiedUser from "@iconify-icons/material-symbols/verified-user";
import visibility from "@iconify-icons/material-symbols/visibility";
import visibilityOff from "@iconify-icons/material-symbols/visibility-off";

function renderIcon(iconData, { size = 24, width, height, ...props }) {
  return (
    <IconifyIcon
      icon={iconData}
      width={width ?? size}
      height={height ?? size}
      {...props}
    />
  );
}

export const Activity = (props) => renderIcon(monitoring, props);
export const AlertCircle = (props) => renderIcon(error, props);
export const ArrowLeft = (props) => renderIcon(arrowBack, props);
export const ArrowRight = (props) => renderIcon(arrowForward, props);
export const ArrowUpRight = (props) => renderIcon(northEast, props);
export const AutoAwesome = (props) => renderIcon(autoAwesome, props);
export const Bell = (props) => renderIcon(notifications, props);
export const BookOpen = (props) => renderIcon(menuBook, props);
export const CheckCircle = (props) => renderIcon(checkCircle, props);
export const CheckCircle2 = (props) => renderIcon(checkCircle, props);
export const ChevronDown = (props) => renderIcon(chevronDown, props);
export const ChevronLeft = (props) => renderIcon(chevronLeft, props);
export const ChevronRight = (props) => renderIcon(chevronRight, props);
export const ClipboardList = (props) => renderIcon(assignment, props);
export const Download = (props) => renderIcon(download, props);
export const ExternalLink = (props) => renderIcon(openInNew, props);
export const Eye = (props) => renderIcon(visibility, props);
export const EyeOff = (props) => renderIcon(visibilityOff, props);
export const FileSpreadsheet = (props) => renderIcon(fileSpreadsheet, props);
export const FileText = (props) => renderIcon(description, props);
export const Globe = (props) => renderIcon(globe, props);
export const GraduationCap = (props) => renderIcon(school, props);
export const Grid2X2 = (props) => renderIcon(apps, props);
export const Heart = ({ fill, ...props }) =>
  renderIcon(fill === "none" ? heartOutline : heartFilled, props);
export const Home = (props) => renderIcon(home, props);
export const Info = (props) => renderIcon(info, props);
export const KeyRound = (props) => renderIcon(key, props);
export const LoaderCircle = (props) => renderIcon(progressActivity, props);
export const LogOut = (props) => renderIcon(logout, props);
export const Mail = (props) => renderIcon(mail, props);
export const MapPin = (props) => renderIcon(locationOn, props);
export const Menu = (props) => renderIcon(menu, props);
export const Pencil = (props) => renderIcon(edit, props);
export const Plus = (props) => renderIcon(add, props);
export const PlusCircle = (props) => renderIcon(addCircle, props);
export const Save = (props) => renderIcon(save, props);
export const Schedule = (props) => renderIcon(schedule, props);
export const Search = (props) => renderIcon(search, props);
export const Settings = (props) => renderIcon(settings, props);
export const ShieldCheck = (props) => renderIcon(verifiedUser, props);
export const ShieldPlus = (props) => renderIcon(adminPanelSettings, props);
export const Star = ({ fill, ...props }) =>
  renderIcon(fill === "none" ? starOutline : star, props);
export const Trash2 = (props) => renderIcon(deleteIcon, props);
export const Upload = (props) => renderIcon(upload, props);
export const UserCheck = (props) => renderIcon(howToReg, props);
export const UserRound = (props) => renderIcon(userCircle, props);
export const Users = (props) => renderIcon(groups, props);
export const X = (props) => renderIcon(close, props);
