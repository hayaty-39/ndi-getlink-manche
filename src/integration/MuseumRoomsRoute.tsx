import type { AppServices } from "../shared/contracts";
import { MuseumRooms } from "../modules/museum";

/** Routes #/rooms, #/room/:id et #/room/:id/:objectId (HA-3). */
export function MuseumRoomsRoute({
  services,
  roomId,
  objectId,
}: {
  services: AppServices;
  roomId?: string;
  objectId?: string;
}) {
  return <MuseumRooms services={services} roomId={roomId} objectId={objectId} />;
}
