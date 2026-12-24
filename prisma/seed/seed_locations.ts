import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { CENTRAL_WAREHOUSE_ID } from '../../src/locations/locations.constants';
import { buildDatabaseUrl } from '../../src/prisma/database-url';

const adapter = new PrismaPg({
  connectionString: buildDatabaseUrl(),
});

const prisma = new PrismaClient({ adapter });

const LOCATIONS: { id: string; code: string; name: string }[] = [
  {
    id: CENTRAL_WAREHOUSE_ID,
    code: 'CM',
    name: 'Centralni magacin',
  },
  {
    id: '205bb345-e93c-5e80-9c4d-7cb310363766',
    code: 'LOGO-EXPO-PODSTANICA',
    name: 'LOGO_EXPO Podstanica',
  },
  {
    id: 'ae38d698-9c9d-5a67-a52c-d79e8c42df8e',
    code: 'LOGO-EXPO-CENTRALNA-HALA',
    name: 'LOGO_EXPO_Centralna hala',
  },
  {
    id: '30946789-8809-5cb1-a22c-19832999f6fa',
    code: 'KEYING-RAFINERIJA',
    name: 'Keying_Rafinerija',
  },
  {
    id: '9aef5a85-700c-5921-8d12-85106be3b12b',
    code: 'TI-EPIC-GAMES',
    name: 'TI_Epic games',
  },
  {
    id: '619f9b2c-4f7f-5dbd-8fb5-5b15eef56d4d',
    code: 'TI-AIR-SERBIA',
    name: 'TI_Air Serbia',
  },
  {
    id: '14a4988d-c7c3-5140-a077-0e7ee3d5a040',
    code: 'STRABAG-MARINA-DORCOL',
    name: 'Strabag_Marina Dorćol',
  },
  {
    id: 'e0fdb616-0c07-5e4a-ab35-1486bbdd391e',
    code: 'EL-AS-2000-BAMBI',
    name: 'EL AS 2000_Bambi',
  },
  {
    id: 'bd0f232a-5434-5a6a-becd-27e479f15881',
    code: 'LOGO-THE-ONE',
    name: 'LOGO_The One',
  },
  {
    id: '82269b61-4d2f-555e-8e8c-bab12057cd2e',
    code: 'TI-HEMOFARM-VRSAC',
    name: 'TI_Hemofarm Vršac',
  },
  {
    id: '8987de30-5694-531a-afbc-a0e5a3094057',
    code: 'TI-BOYSEN',
    name: 'TI_Boysen',
  },
];

/**
 * The central warehouse must always exist. Construction sites are added only to
 * a new database, so sites renamed or deleted by users stay that way.
 */
export async function seedLocations() {
  const isNewDatabase = (await prisma.location.count()) === 0;

  await prisma.location.createMany({
    data: isNewDatabase
      ? LOCATIONS
      : LOCATIONS.filter(location => location.id === CENTRAL_WAREHOUSE_ID),
    skipDuplicates: true,
  });

  console.log('[seed] Locations ready.');
}
