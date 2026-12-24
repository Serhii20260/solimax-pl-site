// src/hooks/usePackages.ts
import { useState, useEffect, useCallback } from 'react';
import type { Package, PackageFilters, PackageSpec } from '../lib/api';
import { apiUrl, fetchPackages, fetchPackageById, normalizePackageAssets } from '../lib/api';
import { priceLabelOf, PRICES } from '../lib/prices.generated';
import { useLanguage } from '../lib/LanguageContext';
import type { SupportedLanguage } from '../lib/i18n';
import { asset, IS_DE } from "../lib/site";
import { amountForSite, localizePriceText } from "../lib/money";

interface UsePackagesState {
  packages: Package[];
  loading: boolean;
  error: string | null;
}

type PackageBase = Omit<
  Package,
  'title' | 'shortDescription' | 'fullDescription' | 'specs' | 'promoLabel'
>;

type PackageCopy = {
  title: string;
  shortDescription: string;
  fullDescription: string;
  specs: PackageSpec[];
  promoLabel: string | null;
};

const nowIso = () => new Date().toISOString();

// Нормалізація шляхів до картинок живе в одному місці — src/lib/api.ts.
const withLocalImage = <T extends { imageUrl: string }>(pkg: T): T => normalizePackageAssets(pkg);


const packageBase = (
  id: string,
  category: Package['category'],
  tier: Package['tier'],
  manufacturerName: string,
  imageUrl: string,
  priceLabel: string | null,
  flags: Pick<Package, 'isPromo' | 'isNew' | 'sortOrder'>,
): PackageBase => ({
  id,
  category,
  tier,
  manufacturerName,
  manufacturerUrl: '',
  imageUrl,
  datasheetUrl: null,
  priceLabel,
  isActive: true,
  ...flags,
  createdAt: nowIso(),
  updatedAt: nowIso(),
});

const BASE_PACKAGES: PackageBase[] = [
  packageBase('anker-smart', 'home', 'premium', 'Anker SOLIX', asset('anker-smart-system.webp'), null, { isPromo: true, isNew: false, sortOrder: 1 }),
  packageBase('anker-x1-5kw', 'home', 'premium', 'Anker SOLIX', asset('anker-x1-5kwh.webp'), null, { isPromo: false, isNew: true, sortOrder: 2 }),
  packageBase('anker-x1-12kw', 'home', 'premium', 'Anker SOLIX', asset('anker-x1-15kwh.webp'), null, { isPromo: false, isNew: true, sortOrder: 3 }),
  packageBase('pv-standard-8', 'home', 'standard', 'Deye + Trina', asset('pakiet-deye.webp'), null, { isPromo: true, isNew: false, sortOrder: 4 }),
  packageBase('pv-standard-10', 'home', 'standard', 'Deye + Trina', asset('pakiet-deye.webp'), null, { isPromo: false, isNew: false, sortOrder: 5 }),
  packageBase('pv-standard-12', 'home', 'standard', 'Deye + Trina', asset('pakiet-deye-2.webp'), null, { isPromo: false, isNew: false, sortOrder: 6 }),
  packageBase('pv-premium-8', 'home', 'premium', 'Sigenergy + AIKO', asset('sigenergy-pakiet.webp'), null, { isPromo: false, isNew: false, sortOrder: 7 }),
  packageBase('pv-premium-10', 'home', 'premium', 'Sigenergy + AIKO', asset('sigenergy-pakiet.webp'), null, { isPromo: false, isNew: false, sortOrder: 8 }),
  packageBase('pv-premium-12', 'home', 'premium', 'Sigenergy + AIKO', asset('sigenergy-pakiet.webp'), null, { isPromo: false, isNew: false, sortOrder: 9 }),
  packageBase('daikin-mt', 'heating', 'standard', 'Daikin', asset('daikin-pakiet.webp'), null, { isPromo: true, isNew: false, sortOrder: 10 }),
  packageBase('daikin-ht', 'heating', 'premium', 'Daikin', asset('daikin-pakiet.webp'), null, { isPromo: true, isNew: false, sortOrder: 11 }),
  packageBase('vaillant-9', 'heating', 'premium', 'Vaillant', asset('vaillant-pakiet.webp'), null, { isPromo: false, isNew: true, sortOrder: 12 }),
  packageBase('vaillant-12', 'heating', 'premium', 'Vaillant', asset('vaillant-pakiet-12.webp'), null, { isPromo: false, isNew: true, sortOrder: 13 }),
  packageBase('biznes-30', 'business', 'standard', 'Deye + Trina', asset('biznes-deye-30kw.webp'), null, { isPromo: false, isNew: false, sortOrder: 14 }),
  packageBase('biznes-100', 'business', 'standard', 'Sungrow + Trina', asset('biznes-sungrow.webp'), null, { isPromo: false, isNew: false, sortOrder: 15 }),
  packageBase('biznes-200', 'business', 'premium', 'Sungrow + Trina', asset('biznes-sungrow.webp'), null, { isPromo: false, isNew: false, sortOrder: 16 }),
  packageBase('carport-hybrid', 'carport', 'standard', 'Deye', asset('carport-hybrid.webp'), null, { isPromo: true, isNew: false, sortOrder: 17 }),
  packageBase('carport-premium', 'carport', 'premium', 'Sigenergy', asset('carport-premium.webp'), null, { isPromo: false, isNew: true, sortOrder: 18 }),
  packageBase('carport-business', 'carport', 'premium', 'Sungrow', asset('carport-biznes.webp'), null, { isPromo: false, isNew: false, sortOrder: 19 }),
];

const PL_COPY: Record<string, PackageCopy> = {
  'anker-smart': {
    title: 'Anker SOLIX Smart System',
    shortDescription: 'Power Dock + 3x Solarbank 3 + 3x BP2700 + 12x RS40P - 10.8 kW PV, 16.16 kWh baterii',
    fullDescription: 'Modulowy ekosystem Anker SOLIX z Power Dock do podlaczenia do domowej rozdzielnicy. Wyjscie 3,600 W.',
    specs: [{ key: 'PV', value: '10.8 kW' }, { key: 'Bateria', value: '16.16 kWh' }, { key: 'Wyjscie', value: '3,600 W' }],
    promoLabel: 'System modulowy',
  },
  'anker-x1-5kw': {
    title: 'Anker SOLIX X1 5 kW',
    shortDescription: '12x AIKO 475W · 5.7 kW · bateria 5 kWh - falownik Anker X1-H5K-T 3F',
    fullDescription: 'Kompaktowy system z falownikiem Anker X1-H5K-T 5 kW i bateria 5 kWh.',
    specs: [{ key: 'PV', value: '5.7 kW' }, { key: 'Bateria', value: '5 kWh' }, { key: 'Falownik', value: '5 kW 3F' }],
    promoLabel: null,
  },
  'anker-x1-12kw': {
    title: 'Anker SOLIX X1 12 kW',
    shortDescription: '24x AIKO 475W · 11.4 kW · bateria 15 kWh - falownik Anker X1-H12K-T 3F',
    fullDescription: 'Mocny system z falownikiem Anker X1-H12K-T 12 kW i bateria 15 kWh.',
    specs: [{ key: 'PV', value: '11.4 kW' }, { key: 'Bateria', value: '15 kWh' }, { key: 'Falownik', value: '12 kW 3F' }],
    promoLabel: null,
  },
  'pv-standard-8': {
    title: 'PV Standard 8 kW',
    shortDescription: 'DEYE SUN-8K-SG05LP3-EU-SM2 + 18x Trina 445W + bateria 6 kWh',
    fullDescription: 'Kompletny system z hybrydowym falownikiem Deye i bateria.',
    specs: [{ key: 'PV', value: '8 kW' }, { key: 'Bateria', value: '6 kWh' }, { key: 'Panele', value: '18x Trina 445W' }],
    promoLabel: 'Bestseller',
  },
  'pv-standard-10': {
    title: 'PV Standard 10 kW',
    shortDescription: 'DEYE SUN-10K-SG05LP3-EU + 22x Trina 445W + bateria 6 kWh',
    fullDescription: 'Rozszerzony system z hybrydowym falownikiem Deye 10 kW.',
    specs: [{ key: 'PV', value: '10 kW' }, { key: 'Bateria', value: '6 kWh' }, { key: 'Panele', value: '22x Trina 445W' }],
    promoLabel: null,
  },
  'pv-standard-12': {
    title: 'PV Standard 12 kW',
    shortDescription: 'DEYE SUN-12K-SG05LP3-EU + 27x Trina 445W + 2x bateria 12 kWh',
    fullDescription: 'Maksymalny system z hybrydowym falownikiem Deye 12 kW i podwojna bateria.',
    specs: [{ key: 'PV', value: '12 kW' }, { key: 'Bateria', value: '12 kWh' }, { key: 'Panele', value: '27x Trina 445W' }],
    promoLabel: null,
  },
  'pv-premium-8': {
    title: 'PV Premium 8 kW',
    shortDescription: 'Sigenergy 8 kW + 8 kWh + 17x AIKO 475W - optymalizacja AI',
    fullDescription: 'System premium z Sigenergy SigenStor all-in-one i panelami AIKO Neostar.',
    specs: [{ key: 'PV', value: '8 kW' }, { key: 'Bateria', value: '8 kWh' }, { key: 'Panele', value: '17x AIKO 475W' }],
    promoLabel: 'Premium',
  },
  'pv-premium-10': {
    title: 'PV Premium 10 kW',
    shortDescription: 'Sigenergy 8 kW + 16 kWh + 21x AIKO 475W - optymalizacja AI + glass-glass',
    fullDescription: 'Rozszerzony system premium z duza bateria i panelami glass-glass.',
    specs: [{ key: 'PV', value: '10 kW' }, { key: 'Bateria', value: '16 kWh' }, { key: 'Panele', value: '21x AIKO 475W' }],
    promoLabel: 'Premium',
  },
  'pv-premium-12': {
    title: 'PV Premium 12 kW',
    shortDescription: 'Sigenergy 12 kW + 16 kWh + 26x AIKO 475W - maksymalna niezaleznosc',
    fullDescription: 'Maksymalny system premium dla wysokiej niezaleznosci od sieci.',
    specs: [{ key: 'PV', value: '12 kW' }, { key: 'Bateria', value: '16 kWh' }, { key: 'Panele', value: '26x AIKO 475W' }],
    promoLabel: 'Premium',
  },
  'daikin-mt': {
    title: 'Daikin Altherma 3 H MT 10 kW',
    shortDescription: 'Nowe domy / ogrzewanie podlogowe - do 65°C, ETVH12 ze zbiornikiem 230 l',
    fullDescription: 'Pompa ciepla Daikin dla nowych domow z ogrzewaniem podlogowym. Czyste Powietrze — do 35 200 zł na pompę powietrze-woda o podwyższonej klasie efektywności (poziom najwyższy; stan na 12.10.2026); wysokość zależy od dochodu.',
    specs: [{ key: 'Moc', value: 'klasa 10 kW' }, { key: 'Temp.', value: 'do 65°C' }, { key: 'Zbiornik CWU', value: '230 l' }],
    promoLabel: 'Czyste Powietrze',
  },
  'daikin-ht': {
    title: 'Daikin Altherma 3 H HT 14 kW',
    shortDescription: 'Starsze grzejniki 80/60°C - do 70°C, ETVH16 ze zbiornikiem 180 l',
    fullDescription: 'Wysokotemperaturowa pompa ciepla Daikin dla budynkow ze starszymi grzejnikami.',
    specs: [{ key: 'Moc', value: '14 kW' }, { key: 'Temp.', value: 'do 70°C' }, { key: 'Zbiornik CWU', value: '180 l' }],
    promoLabel: 'Czyste Powietrze',
  },
  'vaillant-9': {
    title: 'Vaillant aroTHERM Plus 7 kW',
    shortDescription: 'R290 propan GWP=3 - do 75°C, uniTOWER plus + zbiornik 190 l',
    fullDescription: 'Ekologiczna pompa ciepla Vaillant z naturalnym czynnikiem chlodniczym R290.',
    specs: [{ key: 'Moc', value: '7 kW' }, { key: 'Temp.', value: 'do 75°C' }, { key: 'Czynnik', value: 'R290' }],
    promoLabel: 'R290 Eco',
  },
  'vaillant-12': {
    title: 'Vaillant aroTHERM Plus 12 kW',
    shortDescription: 'Starsze grzejniki - do 75°C przy -15°C, uniTOWER plus + zbiornik 190 l',
    fullDescription: 'Mocna pompa ciepla Vaillant dla starszych grzejnikow z R290.',
    specs: [{ key: 'Moc', value: '12 kW' }, { key: 'Temp.', value: 'do 75°C przy -15°C' }, { key: 'Czynnik', value: 'R290' }],
    promoLabel: 'R290 Eco',
  },
  'biznes-30': {
    title: 'PV Biznes 30 kW',
    shortDescription: '2x Deye 15 kW + 65x Trina 460W - opcja BESS BYD 27.6 kWh',
    fullDescription: 'Komercyjny system dla biznesu z opcja magazynu BYD.',
    specs: [{ key: 'PV', value: '30 kW' }, { key: 'Falownik', value: '2x Deye 15 kW' }, { key: 'BESS', value: 'BYD 27.6 kWh' }],
    promoLabel: 'Dla biznesu',
  },
  'biznes-100': {
    title: 'PV Biznes 100 kW',
    shortDescription: 'Sungrow SG110CX + 218x Trina 460W - opcja BESS 225 kWh',
    fullDescription: 'Sredniej skali system komercyjny z Sungrow PowerStack.',
    specs: [{ key: 'PV', value: '100 kW' }, { key: 'Falownik', value: 'Sungrow SG110CX' }, { key: 'BESS', value: '225 kWh' }],
    promoLabel: 'Komercyjna',
  },
  'biznes-200': {
    title: 'PV Biznes 200 kW',
    shortDescription: '2x Sungrow SG110CX + 435x Trina 460W - opcja BESS 514 kWh',
    fullDescription: 'Duzy komercyjny system z podwojnym Sungrow PowerStack.',
    specs: [{ key: 'PV', value: '200 kW' }, { key: 'Falownik', value: '2x Sungrow SG110CX' }, { key: 'BESS', value: '514 kWh' }],
    promoLabel: 'Komercyjna',
  },
  'carport-hybrid': {
    title: 'Carport Hybrid 3F',
    shortDescription: '1 miejsce · 4.3 kWp · Deye 5 kW · ladowarka EV 11 kW AC',
    fullDescription: 'Fotowoltaiczna wiata na 1 miejsce z hybrydowym falownikiem Deye i ladowarka Anker SOLIX V1 Smart EV Charger 11 kW AC.',
    specs: [{ key: 'PV', value: '4.3 kWp' }, { key: 'Falownik', value: 'Deye 5 kW' }, { key: 'Ladowarka EV', value: 'Anker SOLIX V1 Smart EV Charger 11 kW AC (3-fazowy, Type 2)' }],
    promoLabel: 'Carport',
  },
  'carport-premium': {
    title: 'Carport Premium DC EV',
    shortDescription: '1 miejsce · 4.3 kWp · Sigenergy · ladowanie DC 25 kW',
    fullDescription: 'Premium carport PV z Sigenergy i szybkim ladowaniem DC.',
    specs: [{ key: 'PV', value: '4.3 kWp' }, { key: 'Falownik', value: 'Sigenergy 5 kW' }, { key: 'Ladowanie DC', value: '25 kW CCS2' }],
    promoLabel: 'DC Fast',
  },
  'carport-business': {
    title: 'Carport Business Grid',
    shortDescription: '3-10 miejsc · Sungrow · skalowany system od 12 do 50+ kWp',
    fullDescription: 'Modulowy carport biznesowy z falownikiem sieciowym Sungrow.',
    specs: [{ key: 'PV', value: '12-50+ kWp' }, { key: 'Miejsca', value: '3-10' }, { key: 'Falownik', value: 'Sungrow' }],
    promoLabel: 'Dla biznesu',
  },
};

const EN_COPY: Record<string, PackageCopy> = {
  'anker-smart': {
    title: 'Anker SOLIX Smart System',
    shortDescription: 'Power Dock + 3x Solarbank 3 + 3x BP2700 + 12x RS40P - 10.8 kW PV, 16.16 kWh battery',
    fullDescription: 'Modular Anker SOLIX ecosystem with Power Dock for connection to the home distribution board. 3,600 W output.',
    specs: [{ key: 'PV', value: '10.8 kW' }, { key: 'Battery', value: '16.16 kWh' }, { key: 'Output', value: '3,600 W' }],
    promoLabel: 'Modular system',
  },
  'anker-x1-5kw': {
    title: 'Anker SOLIX X1 5 kW',
    shortDescription: '12x AIKO 475W · 5.7 kW · 5 kWh battery - Anker X1-H5K-T 3F inverter',
    fullDescription: 'Compact system with Anker X1-H5K-T 5 kW inverter and 5 kWh battery.',
    specs: [{ key: 'PV', value: '5.7 kW' }, { key: 'Battery', value: '5 kWh' }, { key: 'Inverter', value: '5 kW 3F' }],
    promoLabel: null,
  },
  'anker-x1-12kw': {
    title: 'Anker SOLIX X1 12 kW',
    shortDescription: '24x AIKO 475W · 11.4 kW · 15 kWh battery - Anker X1-H12K-T 3F inverter',
    fullDescription: 'High-power system with Anker X1-H12K-T 12 kW inverter and 15 kWh battery.',
    specs: [{ key: 'PV', value: '11.4 kW' }, { key: 'Battery', value: '15 kWh' }, { key: 'Inverter', value: '12 kW 3F' }],
    promoLabel: null,
  },
  'pv-standard-8': { ...PL_COPY['pv-standard-8'], title: 'PV Standard 8 kW', shortDescription: 'DEYE SUN-8K-SG05LP3-EU-SM2 + 18x Trina 445W + 6 kWh battery', fullDescription: 'Complete system with Deye hybrid inverter and battery.', specs: [{ key: 'PV', value: '8 kW' }, { key: 'Battery', value: '6 kWh' }, { key: 'Panels', value: '18x Trina 445W' }] },
  'pv-standard-10': { ...PL_COPY['pv-standard-10'], title: 'PV Standard 10 kW', shortDescription: 'DEYE SUN-10K-SG05LP3-EU + 22x Trina 445W + 6 kWh battery', fullDescription: 'Expanded system with Deye 10 kW hybrid inverter.', specs: [{ key: 'PV', value: '10 kW' }, { key: 'Battery', value: '6 kWh' }, { key: 'Panels', value: '22x Trina 445W' }] },
  'pv-standard-12': { ...PL_COPY['pv-standard-12'], title: 'PV Standard 12 kW', shortDescription: 'DEYE SUN-12K-SG05LP3-EU + 27x Trina 445W + 2x 12 kWh battery', fullDescription: 'Maximum system with Deye 12 kW hybrid inverter and dual battery.', specs: [{ key: 'PV', value: '12 kW' }, { key: 'Battery', value: '12 kWh' }, { key: 'Panels', value: '27x Trina 445W' }] },
  'pv-premium-8': { ...PL_COPY['pv-premium-8'], title: 'PV Premium 8 kW', shortDescription: 'Sigenergy 8 kW + 8 kWh + 17x AIKO 475W - AI optimization', fullDescription: 'Premium system with Sigenergy SigenStor all-in-one and AIKO Neostar panels.', specs: [{ key: 'PV', value: '8 kW' }, { key: 'Battery', value: '8 kWh' }, { key: 'Panels', value: '17x AIKO 475W' }] },
  'pv-premium-10': { ...PL_COPY['pv-premium-10'], title: 'PV Premium 10 kW', shortDescription: 'Sigenergy 8 kW + 16 kWh + 21x AIKO 475W - AI optimization + glass-glass', fullDescription: 'Expanded premium system with a large battery and glass-glass panels.', specs: [{ key: 'PV', value: '10 kW' }, { key: 'Battery', value: '16 kWh' }, { key: 'Panels', value: '21x AIKO 475W' }] },
  'pv-premium-12': { ...PL_COPY['pv-premium-12'], title: 'PV Premium 12 kW', shortDescription: 'Sigenergy 12 kW + 16 kWh + 26x AIKO 475W - maximum independence', fullDescription: 'Maximum premium system for high independence from the grid.', specs: [{ key: 'PV', value: '12 kW' }, { key: 'Battery', value: '16 kWh' }, { key: 'Panels', value: '26x AIKO 475W' }] },
  'daikin-mt': { ...PL_COPY['daikin-mt'], title: 'Daikin Altherma 3 H MT 10 kW', shortDescription: 'New homes / underfloor heating - up to 65°C, ETVH12 with 230 l tank', fullDescription: 'Daikin heat pump for new homes with underfloor heating. Czyste Powietrze — up to 35,200 zł for an air-to-water heat pump of higher efficiency class (highest level; as of 12.10.2026); the amount depends on income.', specs: [{ key: 'Power', value: '10 kW class' }, { key: 'Temp.', value: 'up to 65°C' }, { key: 'DHW tank', value: '230 l' }] },
  'daikin-ht': { ...PL_COPY['daikin-ht'], title: 'Daikin Altherma 3 H HT 14 kW', shortDescription: 'Older radiators 80/60°C - up to 70°C, ETVH16 with 180 l tank', fullDescription: 'High-temperature Daikin heat pump for buildings with older radiators.', specs: [{ key: 'Power', value: '14 kW' }, { key: 'Temp.', value: 'up to 70°C' }, { key: 'DHW tank', value: '180 l' }] },
  'vaillant-9': { ...PL_COPY['vaillant-9'], title: 'Vaillant aroTHERM Plus 7 kW', shortDescription: 'R290 propane GWP=3 - up to 75°C, uniTOWER plus + 190 l tank', fullDescription: 'Eco heat pump by Vaillant with natural R290 refrigerant.', specs: [{ key: 'Power', value: '7 kW' }, { key: 'Temp.', value: 'up to 75°C' }, { key: 'Refrigerant', value: 'R290' }] },
  'vaillant-12': { ...PL_COPY['vaillant-12'], title: 'Vaillant aroTHERM Plus 12 kW', shortDescription: 'Older radiators - up to 75°C at -15°C, uniTOWER plus + 190 l tank', fullDescription: 'High-power Vaillant heat pump for older radiators with R290.', specs: [{ key: 'Power', value: '12 kW' }, { key: 'Temp.', value: 'up to 75°C at -15°C' }, { key: 'Refrigerant', value: 'R290' }] },
  'biznes-30': { ...PL_COPY['biznes-30'], title: 'PV Business 30 kW', shortDescription: '2x Deye 15 kW + 65x Trina 460W - BYD 27.6 kWh BESS option', fullDescription: 'Commercial system for business with BYD storage option.', specs: [{ key: 'PV', value: '30 kW' }, { key: 'Inverter', value: '2x Deye 15 kW' }, { key: 'BESS', value: 'BYD 27.6 kWh' }], promoLabel: 'For business' },
  'biznes-100': { ...PL_COPY['biznes-100'], title: 'PV Business 100 kW', shortDescription: 'Sungrow SG110CX + 218x Trina 460W - 225 kWh BESS option', fullDescription: 'Mid-scale commercial system with Sungrow PowerStack.', specs: [{ key: 'PV', value: '100 kW' }, { key: 'Inverter', value: 'Sungrow SG110CX' }, { key: 'BESS', value: '225 kWh' }], promoLabel: 'Commercial' },
  'biznes-200': { ...PL_COPY['biznes-200'], title: 'PV Business 200 kW', shortDescription: '2x Sungrow SG110CX + 435x Trina 460W - 514 kWh BESS option', fullDescription: 'Large commercial system with dual Sungrow PowerStack.', specs: [{ key: 'PV', value: '200 kW' }, { key: 'Inverter', value: '2x Sungrow SG110CX' }, { key: 'BESS', value: '514 kWh' }], promoLabel: 'Commercial' },
  'carport-hybrid': { ...PL_COPY['carport-hybrid'], title: 'Carport Hybrid 3F', shortDescription: '1 parking space · 4.3 kWp · Deye 5 kW · 11 kW AC EV charger', fullDescription: 'PV carport for one parking space with a Deye hybrid inverter and an Anker SOLIX V1 Smart EV Charger 11 kW AC.', specs: [{ key: 'PV', value: '4.3 kWp' }, { key: 'Inverter', value: 'Deye 5 kW' }, { key: 'EV charger', value: 'Anker SOLIX V1 Smart EV Charger 11 kW AC (3-phase, Type 2)' }] },
  'carport-premium': { ...PL_COPY['carport-premium'], title: 'Carport Premium DC EV', shortDescription: '1 parking space · 4.3 kWp · Sigenergy · 25 kW DC charging', fullDescription: 'Premium PV carport with Sigenergy and fast DC charging.', specs: [{ key: 'PV', value: '4.3 kWp' }, { key: 'Inverter', value: 'Sigenergy 5 kW' }, { key: 'DC charging', value: '25 kW CCS2' }] },
  'carport-business': { ...PL_COPY['carport-business'], title: 'Carport Business Grid', shortDescription: '3-10 spaces · Sungrow · scalable system from 12 to 50+ kWp', fullDescription: 'Modular business carport with Sungrow grid inverter.', specs: [{ key: 'PV', value: '12-50+ kWp' }, { key: 'Spaces', value: '3-10' }, { key: 'Inverter', value: 'Sungrow' }], promoLabel: 'For business' },
};

// solimax.de: німецькі тексти фолбеку. Польські програми замінено на BEG (KfW 458).
const DE_COPY: Record<string, PackageCopy> = {
  'anker-smart': {
    title: 'Anker SOLIX Smart System',
    shortDescription: 'Power Dock + 3x Solarbank 3 + 3x BP2700 + 12x RS40P - 10,8 kW PV, 16,16 kWh Speicher',
    fullDescription: 'Modulares Anker-SOLIX-Ökosystem mit Power Dock zum Anschluss an den Hausverteiler. Ausgangsleistung 3.600 W.',
    specs: [{ key: 'PV', value: '10,8 kW' }, { key: 'Speicher', value: '16,16 kWh' }, { key: 'Ausgang', value: '3.600 W' }],
    promoLabel: 'Modulares System',
  },
  'anker-x1-5kw': {
    title: 'Anker SOLIX X1 5 kW',
    shortDescription: '12x AIKO 475W · 5,7 kW · Speicher 5 kWh - Wechselrichter Anker X1-H5K-T 3-phasig',
    fullDescription: 'Kompaktes System mit Wechselrichter Anker X1-H5K-T 5 kW und 5-kWh-Speicher.',
    specs: [{ key: 'PV', value: '5,7 kW' }, { key: 'Speicher', value: '5 kWh' }, { key: 'Wechselrichter', value: '5 kW 3-phasig' }],
    promoLabel: null,
  },
  'anker-x1-12kw': {
    title: 'Anker SOLIX X1 12 kW',
    shortDescription: '24x AIKO 475W · 11,4 kW · Speicher 15 kWh - Wechselrichter Anker X1-H12K-T 3-phasig',
    fullDescription: 'Leistungsstarkes System mit Wechselrichter Anker X1-H12K-T 12 kW und 15-kWh-Speicher.',
    specs: [{ key: 'PV', value: '11,4 kW' }, { key: 'Speicher', value: '15 kWh' }, { key: 'Wechselrichter', value: '12 kW 3-phasig' }],
    promoLabel: null,
  },
  'pv-standard-8': {
    title: 'PV Standard 8 kW',
    shortDescription: 'DEYE SUN-8K-SG05LP3-EU-SM2 + 18x Trina 445W + Speicher 6 kWh',
    fullDescription: 'Komplettsystem mit Deye-Hybridwechselrichter und Batteriespeicher.',
    specs: [{ key: 'PV', value: '8 kW' }, { key: 'Speicher', value: '6 kWh' }, { key: 'Module', value: '18x Trina 445W' }],
    promoLabel: 'Bestseller',
  },
  'pv-standard-10': {
    title: 'PV Standard 10 kW',
    shortDescription: 'DEYE SUN-10K-SG05LP3-EU + 22x Trina 445W + Speicher 6 kWh',
    fullDescription: 'Erweitertes System mit Deye-Hybridwechselrichter 10 kW.',
    specs: [{ key: 'PV', value: '10 kW' }, { key: 'Speicher', value: '6 kWh' }, { key: 'Module', value: '22x Trina 445W' }],
    promoLabel: null,
  },
  'pv-standard-12': {
    title: 'PV Standard 12 kW',
    shortDescription: 'DEYE SUN-12K-SG05LP3-EU + 27x Trina 445W + 2x Speicher, 12 kWh',
    fullDescription: 'Maximales System mit Deye-Hybridwechselrichter 12 kW und doppeltem Speicher.',
    specs: [{ key: 'PV', value: '12 kW' }, { key: 'Speicher', value: '12 kWh' }, { key: 'Module', value: '27x Trina 445W' }],
    promoLabel: null,
  },
  'pv-premium-8': {
    title: 'PV Premium 8 kW',
    shortDescription: 'Sigenergy 8 kW + 8 kWh + 17x AIKO 475W - KI-Optimierung',
    fullDescription: 'Premium-System mit Sigenergy SigenStor All-in-One und AIKO-Neostar-Modulen.',
    specs: [{ key: 'PV', value: '8 kW' }, { key: 'Speicher', value: '8 kWh' }, { key: 'Module', value: '17x AIKO 475W' }],
    promoLabel: 'Premium',
  },
  'pv-premium-10': {
    title: 'PV Premium 10 kW',
    shortDescription: 'Sigenergy 8 kW + 16 kWh + 21x AIKO 475W - KI-Optimierung + Glas-Glas',
    fullDescription: 'Erweitertes Premium-System mit großem Speicher und Glas-Glas-Modulen.',
    specs: [{ key: 'PV', value: '10 kW' }, { key: 'Speicher', value: '16 kWh' }, { key: 'Module', value: '21x AIKO 475W' }],
    promoLabel: 'Premium',
  },
  'pv-premium-12': {
    title: 'PV Premium 12 kW',
    shortDescription: 'Sigenergy 12 kW + 16 kWh + 26x AIKO 475W - maximale Unabhängigkeit',
    fullDescription: 'Maximales Premium-System für hohe Unabhängigkeit vom Stromnetz.',
    specs: [{ key: 'PV', value: '12 kW' }, { key: 'Speicher', value: '16 kWh' }, { key: 'Module', value: '26x AIKO 475W' }],
    promoLabel: 'Premium',
  },
  'daikin-mt': {
    title: 'Daikin Altherma 3 H MT 10 kW',
    shortDescription: 'Neubau / Fußbodenheizung - bis 65 °C, ETVH12 mit 230-l-Speicher',
    fullDescription: 'Daikin-Wärmepumpe für Neubauten mit Fußbodenheizung. BEG-Förderung (KfW 458) – Zuschuss bis zu 70 %; die Höhe hängt u. a. vom Haushaltseinkommen ab.',
    specs: [{ key: 'Leistung', value: '10-kW-Klasse' }, { key: 'Temp.', value: 'bis 65 °C' }, { key: 'Warmwasserspeicher', value: '230 l' }],
    promoLabel: 'BEG-Förderung',
  },
  'daikin-ht': {
    title: 'Daikin Altherma 3 H HT 14 kW',
    shortDescription: 'Ältere Heizkörper 80/60 °C - bis 70 °C, ETVH16 mit 180-l-Speicher',
    fullDescription: 'Hochtemperatur-Wärmepumpe von Daikin für Gebäude mit älteren Heizkörpern.',
    specs: [{ key: 'Leistung', value: '14 kW' }, { key: 'Temp.', value: 'bis 70 °C' }, { key: 'Warmwasserspeicher', value: '180 l' }],
    promoLabel: 'BEG-Förderung',
  },
  'vaillant-9': {
    title: 'Vaillant aroTHERM Plus 7 kW',
    shortDescription: 'R290 Propan, GWP = 3 - bis 75 °C, uniTOWER plus + 190-l-Speicher',
    fullDescription: 'Umweltfreundliche Vaillant-Wärmepumpe mit natürlichem Kältemittel R290.',
    specs: [{ key: 'Leistung', value: '7 kW' }, { key: 'Temp.', value: 'bis 75 °C' }, { key: 'Kältemittel', value: 'R290' }],
    promoLabel: 'R290 Eco',
  },
  'vaillant-12': {
    title: 'Vaillant aroTHERM Plus 12 kW',
    shortDescription: 'Ältere Heizkörper - bis 75 °C bei -15 °C, uniTOWER plus + 190-l-Speicher',
    fullDescription: 'Leistungsstarke Vaillant-Wärmepumpe mit R290 für ältere Heizkörper.',
    specs: [{ key: 'Leistung', value: '12 kW' }, { key: 'Temp.', value: 'bis 75 °C bei -15 °C' }, { key: 'Kältemittel', value: 'R290' }],
    promoLabel: 'R290 Eco',
  },
  'biznes-30': {
    title: 'PV Gewerbe 30 kW',
    shortDescription: '2x Deye 15 kW + 65x Trina 460W - optional BESS BYD 27,6 kWh',
    fullDescription: 'Gewerbliches System mit optionalem BYD-Speicher.',
    specs: [{ key: 'PV', value: '30 kW' }, { key: 'Wechselrichter', value: '2x Deye 15 kW' }, { key: 'BESS', value: 'BYD 27,6 kWh' }],
    promoLabel: 'Für Unternehmen',
  },
  'biznes-100': {
    title: 'PV Gewerbe 100 kW',
    shortDescription: 'Sungrow SG110CX + 218x Trina 460W - optional BESS 225 kWh',
    fullDescription: 'Gewerbliches System mittlerer Größe mit Sungrow PowerStack.',
    specs: [{ key: 'PV', value: '100 kW' }, { key: 'Wechselrichter', value: 'Sungrow SG110CX' }, { key: 'BESS', value: '225 kWh' }],
    promoLabel: 'Gewerbe',
  },
  'biznes-200': {
    title: 'PV Gewerbe 200 kW',
    shortDescription: '2x Sungrow SG110CX + 435x Trina 460W - optional BESS 514 kWh',
    fullDescription: 'Großes gewerbliches System mit doppeltem Sungrow PowerStack.',
    specs: [{ key: 'PV', value: '200 kW' }, { key: 'Wechselrichter', value: '2x Sungrow SG110CX' }, { key: 'BESS', value: '514 kWh' }],
    promoLabel: 'Gewerbe',
  },
  'carport-hybrid': {
    title: 'Carport Hybrid 3F',
    shortDescription: '1 Stellplatz · 4,3 kWp · Deye 5 kW · EV-Ladegerät 11 kW AC',
    fullDescription: 'Solar-Carport für einen Stellplatz mit Deye-Hybridwechselrichter und Anker SOLIX V1 Smart EV Charger 11 kW AC.',
    specs: [{ key: 'PV', value: '4,3 kWp' }, { key: 'Wechselrichter', value: 'Deye 5 kW' }, { key: 'EV-Ladegerät', value: 'Anker SOLIX V1 Smart EV Charger 11 kW AC (3-phasig, Typ 2)' }],
    promoLabel: 'Carport',
  },
  'carport-premium': {
    title: 'Carport Premium DC EV',
    shortDescription: '1 Stellplatz · 4,3 kWp · Sigenergy · DC-Laden 25 kW',
    fullDescription: 'Premium-Solar-Carport mit Sigenergy und DC-Schnellladen.',
    specs: [{ key: 'PV', value: '4,3 kWp' }, { key: 'Wechselrichter', value: 'Sigenergy 5 kW' }, { key: 'DC-Laden', value: '25 kW CCS2' }],
    promoLabel: 'DC Fast',
  },
  'carport-business': {
    title: 'Carport Business Grid',
    shortDescription: '3-10 Stellplätze · Sungrow · skalierbar von 12 bis 50+ kWp',
    fullDescription: 'Modularer Gewerbe-Carport mit Sungrow-Netzwechselrichter.',
    specs: [{ key: 'PV', value: '12-50+ kWp' }, { key: 'Stellplätze', value: '3-10' }, { key: 'Wechselrichter', value: 'Sungrow' }],
    promoLabel: 'Für Unternehmen',
  },
};

// Англійська на solimax.de: без польської програми у Daikin.
const EN_DE_COPY: Record<string, PackageCopy> = {
  ...EN_COPY,
  'daikin-mt': { ...EN_COPY['daikin-mt'], fullDescription: 'Daikin heat pump for new homes with underfloor heating. BEG funding (KfW 458) – grant of up to 70%; the amount depends, among other things, on household income.', promoLabel: 'BEG funding' },
  'daikin-ht': { ...EN_COPY['daikin-ht'], promoLabel: 'BEG funding' },
};

const FALLBACK_COPY: Record<SupportedLanguage, Record<string, PackageCopy>> = IS_DE
  ? { pl: DE_COPY, en: EN_DE_COPY, de: DE_COPY }
  : {
    pl: PL_COPY,
    en: EN_COPY,
    de: PL_COPY,
  };

// Ідентифікатори у фолбеку історичні й не збігаються зі slug каталогу.
// Ціну беремо з того самого генерованого джерела, що й решта сайту, — інакше
// фолбек став би ще одним місцем, де ціна живе власним життям.
const FALLBACK_SLUG: Record<string, string> = {
  'anker-smart': 'anker-smart-system',
  'anker-x1-5kw': 'anker-x1-5kw',
  'anker-x1-12kw': 'anker-x1-12kw',
  'pv-standard-8': 'bazik-8kw',
  'pv-standard-10': 'bazik-10kw',
  'pv-standard-12': 'bazik-12kw',
  'pv-premium-8': 'premium-8kw',
  'pv-premium-10': 'premium-10kw',
  'pv-premium-12': 'premium-12kw',
  'daikin-mt': 'daikin-mt-10kw',
  'daikin-ht': 'daikin-ht-14kw',
  'vaillant-9': 'vaillant-7kw',
  'vaillant-12': 'vaillant-12kw',
  'biznes-30': 'biznes-30kw',
  'biznes-100': 'biznes-100kw',
  'biznes-200': 'biznes-200kw',
  'carport-hybrid': 'carport-hybrid-3f',
  'carport-premium': 'carport-premium-dc-ev',
  'carport-business': 'carport-business-grid',
};

const withFallbackPrice = (pkg: Package, language: SupportedLanguage): Package => {
  const slug = FALLBACK_SLUG[pkg.id];
  const label = slug ? localizePriceText(priceLabelOf(slug, language), language) : null;
  if (!label) return pkg;
  return {
    ...pkg,
    priceLabel: label,
    priceNetto: slug ? amountForSite(PRICES[slug]?.netto ?? null) : null,
    priceIndicative: Boolean(slug && PRICES[slug]?.indicative),
  };
};

const getFallbackPackages = (language: SupportedLanguage): Package[] =>
  BASE_PACKAGES.map((base) => withFallbackPrice({
    ...base,
    ...FALLBACK_COPY[language][base.id],
  } as Package, language));

const localizeBannerPackage = (
  pkg: Package,
  language: SupportedLanguage,
): Package => {
  const fallback = FALLBACK_COPY[language][pkg.id];
  return fallback ? { ...pkg, ...fallback } : pkg;
};

/**
 * Hook to fetch packages with filters
 */
export function usePackages(filters: PackageFilters = {}) {
  const [state, setState] = useState<UsePackagesState>({
    packages: [],
    loading: true,
    error: null,
  });

  const refetch = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const data = await fetchPackages(filters);
      setState({ packages: data.map(withLocalImage), loading: false, error: null });
    } catch (err) {
      setState(prev => ({
        ...prev,
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to fetch packages',
      }));
    }
  }, [filters.category, filters.tier, filters.promoOnly, filters.newOnly, filters.activeOnly]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { ...state, refetch };
}

/**
 * Hook to fetch banner packages (promo or new)
 * Falls back to localized proposal packages if DB/API data is unavailable.
 */
export function useBannerPackages() {
  const { language } = useLanguage();
  const [state, setState] = useState<UsePackagesState>({
    packages: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch(apiUrl(`/packages?lang=${language}`));
        if (!response.ok) {
          throw new Error(`Failed to fetch banner packages: ${response.statusText}`);
        }

        const data = (await response.json()) as Package[];
        const bannerPackages = data
          .filter((pkg) => pkg.isPromo || pkg.isNew)
          .map((pkg) => withLocalImage(localizeBannerPackage(pkg, language)));
        const packages = bannerPackages.length > 0 ? bannerPackages : getFallbackPackages(language);
        setState({ packages, loading: false, error: null });
      } catch {
        setState({
          packages: getFallbackPackages(language),
          loading: false,
          error: null,
        });
      }
    };
    load();
  }, [language]);

  return state;
}

/**
 * Hook to fetch single package
 */
export function usePackage(id: string | null) {
  const [pkg, setPackage] = useState<Package | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setPackage(null);
      return;
    }

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchPackageById(id);
        setPackage(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch package');
        setPackage(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  return { package: pkg, loading, error };
}
