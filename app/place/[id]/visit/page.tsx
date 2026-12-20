'use client';
import { useParams } from 'next/navigation';
import { useCoupleCode } from '../../../../hooks/useCoupleCode';
import { usePlaces } from '../../../../hooks/usePlaces';
import AddPlaceForm from '../../../../components/AddPlaceForm';
import { Loading } from '../../../../components/ui';

export default function NewVisitPage() {
  const { id } = useParams<{ id: string }>();
  const { coupleCode } = useCoupleCode();
  const { places } = usePlaces(coupleCode);
  const place = places.find((p) => p.id === id);

  return place ? <AddPlaceForm restaurant={place} /> : <Loading full />;
}
