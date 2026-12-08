import { useEffect, useMemo } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ZoomableImage } from "../components/ImageViewer";
import { useDB } from "../store";

const openRequest = () => window.dispatchEvent(new Event("gsetup:request"));

export default function Projects() {
  const db = useDB();
  const projects = useMemo(
    () => [...(db.projects ?? [])].filter((p) => !p.hidden).sort((a, b) => a.order - b.order),
    [db.projects],
  );

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Проекты и концепции игровых пространств - GSETUP";
    return () => { document.title = previousTitle; };
  }, []);

  return (
    <main className="mx-auto max-w-[1280px] px-4 py-8 md:px-6 md:py-12">
      <nav aria-label="Навигационная цепочка" className="text-xs text-zinc-500">
        <Link to="/" className="hover:text-neon">Главная</Link> / <span className="text-zinc-300">Проекты</span>
      </nav>
      <div className="mb-10 mt-5 max-w-3xl">
        <h1 className="font-display text-3xl font-black uppercase tracking-tight md:text-5xl">Наши <span className="text-neon">проекты</span></h1>
        <p className="mt-4 text-base leading-relaxed text-zinc-300">Игровые комнаты, рабочие места и умные интерьеры. Откройте проект, чтобы ознакомиться с его идеей, решениями и галереей.</p>
      </div>

      {projects.length === 0 ? (
        <div className="card p-10 text-center text-zinc-400">Проектов пока нет. Добавьте их в админке.</div>
      ) : (
        <div className="grid gap-x-8 gap-y-12 md:grid-cols-2">
          {projects.map((project, index) => {
            const cover = project.gallery[0];
            return (
              <article key={project.id} className="project-entry" style={{ animationDelay: `${index * 70}ms` }}>
                {cover ? (
                  <ZoomableImage
                    src={cover.src}
                    alt={cover.alt || project.title}
                    gallery={project.gallery}
                    className="aspect-[16/10] w-full overflow-hidden rounded-lg"
                    imageClassName="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                    imageStyle={{ objectPosition: project.coverPosition || "center" }}
                  />
                ) : (
                  <div className="grid aspect-[16/10] w-full place-items-center rounded-lg bg-white/5 text-xs uppercase text-zinc-500">Нет изображений</div>
                )}
                {project.category && <p className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-neon">{project.category}</p>}
                <Link to={`/projects/${project.slug}`} className="mt-2 flex items-center justify-between gap-4 hover:text-neon">
                  <h2 className="font-display text-xl font-extrabold md:text-2xl">{project.title}</h2>
                  <ArrowRight size={23} className="shrink-0 text-neon" />
                </Link>
                {project.summary && <p className="mt-2 text-sm leading-relaxed text-zinc-400">{project.summary}</p>}
                <Link to={`/projects/${project.slug}`} className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-neon hover:underline">О проекте <ArrowRight size={15} /></Link>
              </article>
            );
          })}
        </div>
      )}

      <section className="mt-16 flex flex-col items-start justify-between gap-5 border-t border-line pt-8 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-extrabold uppercase">Каким будет ваш setup?</h2>
          <p className="mt-2 text-sm text-zinc-400">Обсудим помещение и подберём решение под ваши задачи.</p>
        </div>
        <button type="button" onClick={openRequest} className="btn-neon flex shrink-0 items-center gap-3 rounded-lg px-6 py-3.5 text-xs">Обсудить проект <ArrowRight size={17} /></button>
      </section>
    </main>
  );
}

export function ProjectPage() {
  const { slug } = useParams();
  const db = useDB();
  const project = (db.projects ?? []).find((item) => item.slug === slug && !item.hidden);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = project ? `${project.title} - проекты GSETUP` : "Проект не найден - GSETUP";
    return () => { document.title = previousTitle; };
  }, [project]);

  if (!project) return (
    <main className="mx-auto max-w-[1280px] px-4 py-20 text-center">
      <h1 className="font-display text-3xl font-black">Проект не найден</h1>
      <Link to="/projects" className="btn-neon mt-6 inline-flex items-center gap-2 rounded-lg px-6 py-3 text-xs"><ArrowLeft size={16} /> Все проекты</Link>
    </main>
  );

  const cover = project.gallery[0];

  return (
    <main>
      <div className="mx-auto max-w-[1280px] px-4 py-8 md:px-6">
        <nav aria-label="Навигационная цепочка" className="text-xs text-zinc-500">
          <Link to="/" className="hover:text-neon">Главная</Link> / <Link to="/projects" className="hover:text-neon">Проекты</Link> / <span className="text-zinc-300">{project.title}</span>
        </nav>
        <h1 className="font-display mt-5 text-3xl font-black uppercase tracking-tight md:text-5xl">{project.title}</h1>
        {project.subtitle && <p className="mt-3 text-base text-zinc-400">{project.subtitle}</p>}
      </div>

      {cover && (
        <ZoomableImage
          src={cover.src}
          alt={cover.alt || project.title}
          gallery={project.gallery}
          loading="eager"
          className="aspect-[4/3] w-full overflow-hidden sm:aspect-[16/8] xl:max-h-[650px]"
          imageClassName="h-full w-full object-cover"
          imageStyle={{ objectPosition: project.coverPosition || "center" }}
        />
      )}

      <div className="mx-auto max-w-[1280px] px-4 py-10 md:px-6 md:py-14">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
          <section>
            <h2 className="font-display text-xl font-extrabold uppercase">Идея пространства</h2>
            {project.summary && <p className="mt-4 text-sm leading-relaxed text-zinc-300">{project.summary}</p>}
            {project.task && <p className="mt-4 text-sm leading-relaxed text-zinc-400">{project.task}</p>}
          </section>
          {project.solutions.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-extrabold uppercase">Что предусмотрено</h2>
              <ul className="mt-4 divide-y divide-line">
                {project.solutions.map((solution, index) => (
                  <li key={index} className="flex gap-4 py-4 text-sm leading-relaxed text-zinc-300"><span className="shrink-0 font-semibold text-neon">0{index + 1}</span><span>{solution}</span></li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {project.gallery.length > 0 && (
          <section className="mt-12">
            <h2 className="font-display text-xl font-extrabold uppercase">Материалы концепции</h2>
            <p className="mt-2 text-sm text-zinc-400">Нажмите на изображение, чтобы рассмотреть его на весь экран.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {project.gallery.map((image, index) => (
                <figure key={index}>
                  <ZoomableImage src={image.src} alt={image.alt || project.title} gallery={project.gallery} index={index} className="aspect-[4/3] w-full overflow-hidden rounded-lg" />
                  {image.alt && <figcaption className="mt-2 text-xs leading-relaxed text-zinc-500">{image.alt}</figcaption>}
                </figure>
              ))}
            </div>
          </section>
        )}

        {project.result && (
          <section className="mt-12 max-w-3xl">
            <h2 className="font-display text-xl font-extrabold uppercase">Что даёт этот подход</h2>
            <p className="mt-4 text-sm leading-relaxed text-zinc-300">{project.result}</p>
          </section>
        )}

        <div className="mt-12 flex flex-wrap items-center justify-between gap-5 border-t border-line pt-8">
          <Link to="/projects" className="flex items-center gap-2 text-sm text-zinc-300 hover:text-neon"><ArrowLeft size={17} /> Все проекты</Link>
          <button type="button" onClick={openRequest} className="btn-neon flex items-center gap-3 rounded-lg px-6 py-3.5 text-xs">Хочу свой проект <ArrowRight size={17} /></button>
        </div>
      </div>
    </main>
  );
}
