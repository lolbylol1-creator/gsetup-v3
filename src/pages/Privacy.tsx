import { Link } from "react-router-dom";

export default function Privacy() {
  return (
    <main className="mx-auto w-full max-w-[1000px] px-4 py-16 md:px-6 md:py-24">
      <div className="mb-10">
        <div className="mb-3 text-[11px] uppercase tracking-[0.22em] text-neon">GSETUP.RU</div>
        <h1 className="text-3xl font-semibold tracking-tight text-white md:text-5xl">Политика конфиденциальности</h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-zinc-400">
          На этой странице размещается политика обработки персональных данных и конфиденциальности сайта GSETUP.RU.
        </p>
      </div>

      <section className="space-y-8 rounded-2xl border border-white/10 bg-white/[0.025] p-6 md:p-10">
        <div>
          <h2 className="text-xl font-medium text-white">1. Общие положения</h2>
          <p className="mt-3 text-sm leading-7 text-zinc-400">
            Настоящий документ описывает общие принципы обработки персональных данных пользователей сайта GSETUP.RU.
          </p>
        </div>
        <div>
          <h2 className="text-xl font-medium text-white">2. Какие данные могут обрабатываться</h2>
          <p className="mt-3 text-sm leading-7 text-zinc-400">
            При обращении через формы сайта пользователь может самостоятельно предоставить имя, номер телефона,
            адрес электронной почты и сведения о задаче. Объём данных зависит от содержания конкретного обращения.
          </p>
        </div>
        <div>
          <h2 className="text-xl font-medium text-white">3. Цели обработки</h2>
          <p className="mt-3 text-sm leading-7 text-zinc-400">
            Данные используются для обработки обращений, связи с пользователем, подготовки предложений и предоставления
            запрошенной информации об услугах.
          </p>
        </div>
        <div>
          <h2 className="text-xl font-medium text-white">4. Безопасность и хранение</h2>
          <p className="mt-3 text-sm leading-7 text-zinc-400">
            Данные обрабатываются в объёме, необходимом для указанных целей, и не должны использоваться для целей,
            несовместимых с предоставленным пользователем обращением.
          </p>
        </div>
        <div>
          <h2 className="text-xl font-medium text-white">5. Контакты</h2>
          <p className="mt-3 text-sm leading-7 text-zinc-400">
            По вопросам обработки персональных данных можно обратиться по адресу: info@gsetup.ru.
          </p>
        </div>
        <div className="border-t border-white/10 pt-6">
          <p className="text-xs leading-6 text-zinc-500">
            Важно: перед публикацией документа необходимо проверить реквизиты оператора, актуальный порядок обработки
            персональных данных, используемые сервисы аналитики и формы сайта.
          </p>
        </div>
      </section>

      <div className="mt-8">
        <Link to="/" className="text-sm text-neon hover:underline">← Вернуться на главную</Link>
      </div>
    </main>
  );
}
