// Настройки сайта GSETUP. Меняйте значения здесь.
// assetUrl строит путь от Vite base ("/"), поэтому при деплое в корень домена
// это даёт "/api/lead.php" (а при деплое в подкаталог — "<подкаталог>/api/lead.php").
import { assetUrl } from "./utils/assets";

export const CONFIG = {
  // Данные для входа в админку (демо-режим, хранится в браузере).
  // После подключения серверной части (PHP/Node на Timeweb) замените на реальную авторизацию.
  adminLogin: "admin",
  adminPassword: "gsetup2025",

  // URL серверного обработчика заявок (public/api/lead.php отправляет их в Telegram).
  leadsEndpoint: assetUrl("api/lead.php"),

  // Реквизиты для кнопок «Звонок», «WhatsApp», «Telegram».
  phone: "tel:+79219729001",
  phoneText: "+7 (921) 972-90-01",
  whatsapp: "https://wa.me/79219729001",
  // Укажите рабочий @username: https://t.me/<username>
  telegram: "https://t.me/gsetup",
  // Адрес для приёма заявок (нужен серверный обработчик на хостинге).
  email: "info@gsetup.ru",
};
