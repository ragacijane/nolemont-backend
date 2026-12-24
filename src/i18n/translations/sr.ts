import type { enTranslations } from './en';

/** The same keys as English, with any text as the value. */
type TranslationShape<T> = {
  [K in keyof T]: T[K] extends string ? string : TranslationShape<T[K]>;
};

export const srTranslations: TranslationShape<typeof enTranslations> = {
  common: {
    response: {
      ok: 'Zahtev je uspešno izvršen.',
      created: 'Stavka je uspešno kreirana.',
    },
  },
  errors: {
    http: {
      bad_request: 'Uneti podaci nisu ispravni.',
      unauthorized: 'Niste prijavljeni ili je prijava istekla.',
      forbidden: 'Nemate dozvolu za ovu radnju.',
      not_found: 'Tražena stavka ne postoji.',
      conflict: 'Radnja nije moguća u trenutnom stanju. Osvežite podatke.',
      payload_too_large: 'Fajl je prevelik.',
      internal_server_error: 'Greška na serveru. Pokušajte ponovo.',
    },
    validation: {
      failed: 'Neka od polja nisu ispravno popunjena.',
    },
    server: {
      unexpected: 'Neočekivana greška na serveru. Pokušajte ponovo.',
    },
    auth: {
      invalid_credentials: 'Email ili lozinka nisu ispravni.',
      incorrect_password: 'Lozinka nije ispravna.',
      refresh_token_missing: 'Prijava je istekla. Prijavite se ponovo.',
      refresh_token_mismatch: 'Prijava je istekla. Prijavite se ponovo.',
      refresh_token_or_user_id_missing:
        'Prijava je istekla. Prijavite se ponovo.',
      credentials_missing: 'Niste prijavljeni ili je prijava istekla.',
      forbidden_resource: 'Nemate dozvolu za ovu radnju.',
    },
    users: {
      email_already_exists: 'Korisnik sa emailom {{email}} već postoji.',
      not_found_by_id: 'Korisnik ne postoji. Možda je u međuvremenu obrisan.',
      not_found_by_email: 'Korisnik sa emailom {{email}} ne postoji.',
      has_records:
        'Korisnik je unosio premeštaje ili otpremnice i ne može biti obrisan. Umesto toga ga deaktivirajte.',
      own_account: 'Ne možete obrisati ili deaktivirati sopstveni nalog.',
    },
    roles: {
      already_exists_by_name: 'Uloga {{name}} već postoji.',
      not_found_by_id: 'Uloga ne postoji.',
    },
    locations: {
      not_found_by_id:
        'Gradilište ne postoji. Možda je u međuvremenu obrisano.',
      already_exists_by_code:
        'Gradilište ili magacin sa šifrom {{code}} već postoji.',
      in_use:
        'Gradilište je već korišćeno i ne može biti obrisano. Umesto toga ga zatvorite.',
      central_warehouse: 'Centralni magacin ne može biti zatvoren ni obrisan.',
      cannot_close:
        'Gradilište ne može da se zatvori. Preostalo komada alata: {{tools}}, premeštaja bez otpremnice: {{transfers}}.',
      closed:
        'Polazno ili odredišno gradilište je zatvoreno. Prvo ga ponovo otvorite.',
    },
    catalog: {
      not_found: 'Stavka ne postoji. Možda je u međuvremenu obrisana.',
      already_exists: 'Stavka sa ovom šifrom, nazivom ili modelom već postoji.',
      in_use: 'Stavka se koristi na alatima i ne može biti obrisana.',
      invalid_reference:
        'Izabrana kategorija, brend ili tip alata nisu ispravni. Proverite da li tip pripada izabranoj grupi.',
    },
    articles: {
      not_found: 'Alat ne postoji. Možda je u međuvremenu obrisan.',
      already_exists: 'Alat sa ovom šifrom ili serijskim brojem već postoji.',
      model_exists:
        'Ovaj brend i model već postoje kao alat {{code}}. Dodajte komade tom alatu.',
      has_transfers:
        'Alat je već premeštan i ne može biti obrisan jer ima istoriju.',
      invalid_image: 'Slika mora biti u formatu JPG, PNG ili WebP.',
      quantity_required: 'Unesite količinu.',
      serial_numbers_required: 'Unesite bar jedan serijski broj.',
      serial_number_exists: 'Serijski broj {{serialNumber}} već postoji.',
      serial_number_not_found: 'Komad sa ovim serijskim brojem ne postoji.',
    },
    transfers: {
      not_found: 'Premeštaj ne postoji. Možda je u međuvremenu odbačen.',
      on_delivery_note:
        'Premeštaj je na otpremnici. Prvo ga izbacite sa otpremnice.',
      moved_again:
        'Alat je posle ovog premeštaja ponovo premešten, pa premeštaj ne može da se odbaci. Prvo odbacite noviji premeštaj ili vratite alat.',
      same_location: 'Polazno i odredišno mesto moraju biti različiti.',
      pieces_required: 'Izaberite komade ili unesite količinu za premeštaj.',
      not_enough_stock:
        'Na polaznom mestu više nema izabranih komada ili tražene količine. Osvežite podatke.',
      destination_closed:
        'Odredišno gradilište je zatvoreno. Izaberite drugo ili ga prvo ponovo otvorite.',
      article_or_location_not_found: 'Alat ili gradilište više ne postoji.',
    },
    delivery_notes: {
      not_found: 'Otpremnica ne postoji.',
      transfers_not_found: 'Neki od izabranih premeštaja ne postoji.',
      already_on_note:
        'Neki od izabranih premeštaja već ima otpremnicu. Osvežite podatke.',
      mixed_routes:
        'Svi premeštaji na jednoj otpremnici moraju imati isto polazno i odredišno mesto.',
      items_required: 'Otpremnica mora imati bar jednu stavku.',
      year_changed:
        'Datum mora ostati u {{year}}. godini, jer broj otpremnice pripada toj godini.',
    },
    files: {
      not_found_by_id: 'Fajl ne postoji.',
      delete_from_filesystem_failed: 'Fajl nije moguće obrisati.',
    },
    s3: {
      upload_failed: 'Čuvanje fajla nije uspelo. Pokušajte ponovo.',
      object_body_missing: 'Fajl je prazan ili oštećen.',
      object_not_found: 'Fajl ne postoji.',
      download_failed: 'Preuzimanje fajla nije uspelo. Pokušajte ponovo.',
      delete_failed: 'Brisanje fajla nije uspelo. Pokušajte ponovo.',
      check_failed: 'Provera fajla nije uspela. Pokušajte ponovo.',
      list_failed: 'Učitavanje fajlova nije uspelo. Pokušajte ponovo.',
    },
  },
  validation: {
    common: {
      is_not_empty: 'Polje "{{property}}" je obavezno.',
      is_email: 'Polje "{{property}}" mora biti ispravna email adresa.',
      is_uuid: 'Polje "{{property}}" nema ispravnu vrednost.',
      is_string: 'Polje "{{property}}" mora biti tekst.',
      is_array: 'Polje "{{property}}" mora biti lista.',
      array_not_empty: 'Izaberite bar jednu stavku za "{{property}}".',
      is_enum: 'Polje "{{property}}" nema dozvoljenu vrednost.',
      is_object: 'Polje "{{property}}" nije ispravno.',
      is_int: 'Polje "{{property}}" mora biti ceo broj.',
      is_number: 'Polje "{{property}}" mora biti broj.',
      min: 'Najmanja vrednost za polje "{{property}}" je {{constraints.0}}.',
      max: 'Najveća vrednost za polje "{{property}}" je {{constraints.0}}.',
      is_image_path: 'Polje "{{property}}" mora početi sa /images/.',
      is_date_string: 'Polje "{{property}}" mora biti ispravan datum.',
    },
    fields: {
      address: 'Adresa',
      articleId: 'Alat',
      brandId: 'Brend',
      catalogNumber: 'Kataloški broj',
      categoryId: 'Kategorija',
      code: 'Šifra',
      description: 'Opis',
      email: 'Email',
      firstName: 'Ime',
      fromLocationId: 'Polazno mesto',
      groupId: 'Funkcionalna grupa',
      imagePath: 'Putanja slike',
      impactTypeId: 'Režim udara',
      invoiceNumber: 'Broj računa',
      issuedAt: 'Datum izdavanja',
      issuedBy: 'Izdao',
      issuePlace: 'Mesto izdavanja',
      lastName: 'Prezime',
      modelNumber: 'Model',
      name: 'Naziv',
      note: 'Napomena',
      openedAt: 'Datum otvaranja',
      password: 'Lozinka',
      permissions: 'Dozvole',
      powerSourceId: 'Izvor napajanja',
      primaryContact: 'Glavna osoba',
      purchaseDate: 'Datum kupovine',
      quantity: 'Količina',
      receivedBy: 'Primio',
      roleId: 'Uloga',
      serialNumber: 'Serijski broj',
      serialNumberIds: 'Komadi',
      serialNumbers: 'Serijski brojevi',
      status: 'Status',
      toLocationId: 'Odredišno mesto',
      toolGroupId: 'Funkcionalna grupa',
      toolTypeId: 'Tip alata',
      transferDate: 'Datum premeštaja',
      transferIds: 'Premeštaji',
      unit: 'Jedinica mere',
      vendor: 'Prodavac',
    },
  },
};
