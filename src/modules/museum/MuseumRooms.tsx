import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import type { AppServices, Lang, MuseumObject } from "../../shared/contracts";
import { museumRooms, objectsByRoom, type MuseumRoom } from "../../content/museum";
import { Badge, ButtonLink, Icon, SectionTitle, StateScreen } from "../../shared/components";
import { ensureMuseumMessages } from "./museum.messages";
import { Relic } from "./Relic";
import { ROOM_ACCENT } from "./roomAccent";
import { lightLevel, seenIn } from "./roomLight";
import "./MuseumRooms.css";

export interface MuseumRoomsProps {
  services: AppServices;
  /** Absent : liste des 3 salles (#/rooms). Présent : la salle (#/room/:id). */
  roomId?: string;
  /** Fiche ouverte dans la salle (#/room/:id/:objectId). */
  objectId?: string;
}

type T = (key: string, vars?: Record<string, string | number>) => string;

const accentStyle = (room: MuseumRoom) =>
  ({ "--room-accent": ROOM_ACCENT[room.id] }) as CSSProperties;

/**
 * Fiches déjà vues (ProgressData.completedExhibitions), lues et écrites via StorageService.
 * `reveal` : la fiche ouverte est-elle vue pour la première fois ? (null tant qu'on ne le sait pas.)
 * Décidé à la PREMIÈRE lecture du stockage, pour qu'un second rendu ne l'annule pas.
 */
function useSeen(services: AppServices, objectId: string | undefined): { seen: Set<string>; reveal: boolean | null } {
  const { storage } = services;
  const [seen, setSeen] = useState<Set<string>>(() => new Set());
  const [loaded, setLoaded] = useState(false);
  const firstVisit = useRef(new Map<string, boolean>());

  useEffect(() => {
    let cancelled = false;
    void storage.getProgress().then(async (progress) => {
      let list = progress.completedExhibitions;
      if (objectId && !firstVisit.current.has(objectId)) firstVisit.current.set(objectId, !list.includes(objectId));
      if (objectId && !list.includes(objectId)) {
        list = (await storage.updateProgress({ completedExhibitions: [...list, objectId] }))
          .completedExhibitions;
      }
      if (!cancelled) {
        setSeen(new Set(list));
        setLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [storage, objectId]);

  const reveal = objectId && loaded ? (firstVisit.current.get(objectId) ?? false) : null;
  return { seen, reveal };
}

/** Met le focus sur le titre à chaque changement d'écran (clavier, lecteurs d'écran). */
function useFocusOnChange(key: string) {
  const ref = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.focus();
    window.scrollTo({ top: 0 });
  }, [key]);
  return ref;
}

/**
 * Salles et fiches du musée (HA-3) : « une galerie dans l'abysse ».
 * #/rooms : 3 portes · #/room/:id : couloir de 4 reliques · #/room/:id/:objectId : la fiche (point focal).
 */
export function MuseumRooms({ services, roomId, objectId }: MuseumRoomsProps) {
  const { language } = services;
  ensureMuseumMessages(language);
  const lang = language.getLang();
  const t: T = (key, vars) => language.t(key, vars);

  const { seen, reveal } = useSeen(services, roomId ? objectId : undefined);
  const headingRef = useFocusOnChange(`${roomId ?? ""}/${objectId ?? ""}`);

  if (!roomId) return <RoomsIndex lang={lang} t={t} seen={seen} headingRef={headingRef} />;

  const room = museumRooms.find((r) => r.id === roomId);
  if (!room)
    return (
      <NotFound
        title={t("museum.room.notFound")}
        text={t("museum.room.notFoundText")}
        back={t("museum.room.back")}
        href="#/rooms"
      />
    );

  const objects = objectsByRoom(room.id);
  if (objectId) {
    const object = objects.find((o) => o.id === objectId);
    if (!object) {
      return (
        <NotFound
          title={t("museum.object.notFound")}
          text={t("museum.object.notFoundText")}
          back={t("museum.object.back", { room: room.title[lang] })}
          href={`#/room/${room.id}`}
        />
      );
    }
    return (
      <ObjectRecord room={room} object={object} lang={lang} t={t} headingRef={headingRef} key={object.id} reveal={reveal} />
    );
  }

  return <RoomView room={room} objects={objects} lang={lang} t={t} seen={seen} headingRef={headingRef} />;
}

interface ScreenProps {
  lang: Lang;
  t: T;
  headingRef: RefObject<HTMLHeadingElement>;
}

function RoomsIndex({ lang, t, seen, headingRef }: ScreenProps & { seen: Set<string> }) {
  return (
    <div className="ms-gallery">
      <SectionTitle
        as="h1"
        className="ms-gallery__head"
        eyebrow={t("museum.rooms.eyebrow")}
        lead={t("museum.rooms.lead")}
        titleRef={headingRef}
      >
        {t("museum.rooms.title")}
      </SectionTitle>

      <ol className="ms-doors">
        {museumRooms.map((room, i) => {
          const objects = objectsByRoom(room.id);
          const seenCount = seenIn(
            objects.map((o) => o.id),
            seen,
          );
          const level = lightLevel(seenCount, objects.length);
          return (
            <li key={room.id} className="ms-door" style={accentStyle(room)} data-light={level}>
              <a className="ms-door__link" href={`#/room/${room.id}`}>
                <span className="ms-door__glow" aria-hidden="true" />
                <span className="ms-door__index" aria-hidden="true">
                  0{i + 1}
                </span>
                <span className="ms-door__name">{room.title[lang]}</span>
                <span className="ms-door__intro">{room.intro[lang]}</span>
                <span className="ms-door__meta">
                  {t("museum.rooms.count", { count: objects.length })}
                  {seenCount > 0 && (
                    <>
                      <span aria-hidden="true"> · </span>
                      {t("museum.rooms.seen", { seen: seenCount, total: objects.length })}
                    </>
                  )}
                  {level === 3 && (
                    <span className="ms-door__lit">
                      <Icon name="check" size={14} />
                      {t("museum.light.lit")}
                    </span>
                  )}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function RoomView({
  room,
  objects,
  lang,
  t,
  seen,
  headingRef,
}: ScreenProps & { room: MuseumRoom; objects: MuseumObject[]; seen: Set<string> }) {
  const seenCount = seenIn(
    objects.map((o) => o.id),
    seen,
  );
  const level = lightLevel(seenCount, objects.length);
  return (
    <div className="ms-gallery ms-gallery--room" style={accentStyle(room)} data-light={level}>
      <span className="ms-gallery__light" aria-hidden="true" />
      <a className="ms-back" href="#/rooms">
        <BackIcon />
        {t("museum.room.back")}
      </a>
      <h1 className="ms-gallery__title ms-gallery__title--room" ref={headingRef} tabIndex={-1}>
        {room.title[lang]}
      </h1>
      <p className="ms-gallery__lead">{room.intro[lang]}</p>
      <p className="ms-light" data-light={level}>
        <span className="ms-light__bulbs" aria-hidden="true">
          {objects.map((o) => (
            <span key={o.id} className="ms-light__bulb" data-on={seen.has(o.id) ? "true" : "false"} />
          ))}
        </span>
        {t(`museum.light.level${level}`, { seen: seenCount, total: objects.length })}
      </p>

      <ol className="ms-corridor" aria-label={t("museum.room.label", { room: room.title[lang] })}>
        {objects.map((object) => (
          <li
            key={object.id}
            className="ms-plinth"
            data-projection={object.isProjection ? "true" : "false"}
            data-seen={seen.has(object.id) ? "true" : "false"}
          >
            <a className="ms-plinth__link" href={`#/room/${room.id}/${object.id}`}>
              <Relic src={object.imageSrc} label="" projection={object.isProjection} />
              <span className="ms-plinth__year">{object.year}</span>
              <span className="ms-plinth__title">{object.title[lang]}</span>
              <span className="ms-plinth__summary">{object.summary[lang]}</span>
              <span className="ms-plinth__tags">
                {object.isProjection && <Badge variant="projection">{t("museum.object.projection")}</Badge>}
                {seen.has(object.id) && (
                  <span className="ms-seen">
                    <span className="ms-seen__dot" aria-hidden="true" />
                    {t("museum.object.seen")}
                  </span>
                )}
              </span>
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ObjectRecord({
  room,
  object,
  lang,
  t,
  headingRef,
  reveal,
}: ScreenProps & { room: MuseumRoom; object: MuseumObject; reveal: boolean | null }) {
  // HA-13 : première visite = la relique se révèle (rideau de lumière de bas en haut), une seule fois.
  const state = reveal === null ? "pending" : reveal ? "reveal" : "shown";
  return (
    <article
      className="ms-record"
      style={accentStyle(room)}
      data-projection={object.isProjection ? "true" : "false"}
      data-reveal={state}
    >
      <a className="ms-back" href={`#/room/${room.id}`}>
        <BackIcon />
        {t("museum.object.back", { room: room.title[lang] })}
      </a>

      <div className="ms-record__stage">
        <span className="ms-record__watermark" aria-hidden="true">
          {object.year}
        </span>
        <div className="ms-record__plinth">
          <div className="ms-record__halo" aria-hidden="true" />
          <span className="ms-reveal">
            <span className="ms-reveal__inner">
              <Relic src={object.imageSrc} label={object.title[lang]} projection={object.isProjection} size="l" />
            </span>
            <span className="ms-reveal__edge" aria-hidden="true" />
          </span>
        </div>
      </div>

      <div className="ms-record__text">
        {state === "reveal" && (
          <p className="ms-record__revealed" role="status">
            <span className="ms-seen__dot" aria-hidden="true" />
            {t("museum.light.revealed")}
          </p>
        )}
        <p className="ms-record__year">
          {object.year}
          {object.isProjection && <Badge variant="projection">{t("museum.object.projection")}</Badge>}
        </p>
        <h1 className="ms-record__title" ref={headingRef} tabIndex={-1}>
          {object.title[lang]}
        </h1>
        <p className="ms-record__summary">{object.summary[lang]}</p>
        <p className="ms-record__details">{object.details[lang]}</p>
        {object.isProjection ? (
          <p className="ms-record__note">{t("museum.object.projectionNote")}</p>
        ) : (
          <p className="ms-record__source">
            <span className="ms-record__source-label">{t("museum.object.source")}</span>
            {object.source}
          </p>
        )}
      </div>
    </article>
  );
}

/** KH-9 : page introuvable = un état clair avec le portail, une phrase positive et le chemin du retour. */
function NotFound({ title, text, back, href }: { title: string; text: string; back: string; href: string }) {
  return (
    <StateScreen
      title={title}
      text={text}
      actions={
        <ButtonLink href={href} variant="secondary" icon="chevron-left" iconPosition="start">
          {back}
        </ButtonLink>
      }
    />
  );
}

function BackIcon() {
  return <Icon name="chevron-left" />;
}
