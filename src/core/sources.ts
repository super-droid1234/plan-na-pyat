/** Все источники цифр сайта. Каждое число в интерфейсе ссылается сюда через id. */
export interface Source {
  id: string;
  /** короткая подпись у цифры */
  short: string;
  title: string;
  org: string;
  url: string;
  /** когда опубликовано или на какую дату данные */
  date: string;
  /** когда мы проверили */
  checked: string;
  what: string;
}

const CHECKED = '01.12.2026';

export const SOURCES: Source[] = [
  {
    id: 'rosstat',
    short: 'Росстат',
    title: 'Средние потребительские цены (тарифы) на товары и услуги, показатель 31448',
    org: 'Росстат, ЕМИСС',
    url: 'https://www.fedstat.ru/indicator/31448',
    date: 'сентябрь 2026 (последний месяц в ЕМИСС на 01.12.2026)',
    checked: CHECKED,
    what: 'Цены по 13 регионам программы и по России: подгузники, смеси, детские консервы, творожок, обычные продукты.',
  },
  {
    id: 'fund-news',
    short: 'фонд «Выручаем»',
    title: '«Пятёрочка» направила 5 млн рублей на помощь беременным женщинам и мамам малышей',
    org: 'Благотворительный фонд «Выручаем»',
    url: 'https://xn--80adk2ars2a3a.xn--p1ai/news/pomosh-beremennym-5-milionov-pyaterochka',
    date: '30.11.2026',
    checked: CHECKED,
    what: 'Условия программы: сертификат 5 000 ₽ в месяц полгода, 170 женщин, 14 регионов, беременные с 5-го месяца и мамы малышей до года.',
  },
  {
    id: 'mr-norms',
    short: 'МР 2.3.1.0253-21',
    title: 'МР 2.3.1.0253-21 «Нормы физиологических потребностей в энергии и пищевых веществах для различных групп населения РФ»',
    org: 'Роспотребнадзор',
    url: 'https://legalacts.ru/doc/mr-2310253-21-231-gigiena-gigiena-pitanija-ratsionalnoe-pitanie-normy/',
    date: '22.07.2021',
    checked: CHECKED,
    what: 'Табл. 14 (женщины), 19 и 20 (беременные и кормящие), 21 (дети до года).',
  },
  {
    id: 'pediatr-program',
    short: 'Союз педиатров',
    title: 'Программа оптимизации вскармливания детей первого года жизни в Российской Федерации',
    org: 'Союз педиатров России, НМИЦ здоровья детей',
    url: 'https://www.pediatr-russia.ru/information/dokumenty/other-docs/nacprog1year_2019.pdf',
    date: '2019',
    checked: CHECKED,
    what: 'Табл. 5.1 (схема прикорма, с. 47), табл. 7.5 (объём смеси, с. 61), табл. 7.6 (разведение, с. 62), с. 44 и 49 (объём во 2-м полугодии), с. 46–48 (окно прикорма, промышленный и домашний прикорм), с. 96 (частота стула).',
  },
  {
    id: 'who-feeding',
    short: 'ВОЗ',
    title: 'Кормление детей грудного и раннего возраста',
    org: 'ВОЗ',
    url: 'https://www.who.int/ru/news-room/fact-sheets/detail/infant-and-young-child-feeding',
    date: '2026',
    checked: CHECKED,
    what: 'Только грудное молоко первые 6 месяцев, с 6 месяцев прикорм, грудное вскармливание до 2 лет и дольше.',
  },
  {
    id: 'nhs-nappies',
    short: 'NHS',
    title: 'How to change your baby\'s nappy',
    org: 'NHS (Национальная служба здравоохранения Великобритании)',
    url: 'https://www.nhs.uk/baby/caring-for-a-newborn/how-to-change-your-babys-nappy/',
    date: '27.08.2024',
    checked: CHECKED,
    what: 'Маленьким детям подгузник меняют до 10–12 раз в сутки, детям постарше около 6–8 раз.',
  },
  {
    id: 'aap-diapers',
    short: 'AAP',
    title: 'Changing Diapers',
    org: 'Американская академия педиатрии (healthychildren.org)',
    url: 'https://www.healthychildren.org/English/ages-stages/baby/diapers-clothing/Pages/Changing-Diapers.aspx',
    date: '19.05.2021',
    checked: CHECKED,
    what: 'До 8–12 подгузников в сутки.',
  },
  {
    id: 'gost-diapers',
    short: 'ГОСТ Р 52557-2020',
    title: 'ГОСТ Р 52557-2020 «Подгузники детские. Общие технические условия»',
    org: 'Росстандарт',
    url: 'https://files.stroyinf.ru/Data2/1/4293719/4293719471.htm',
    date: '01.11.2020',
    checked: CHECKED,
    what: 'Даёт только названия размеров (для новорождённых, мини, миди, макси, юниор) без килограммов: диапазон веса указывает производитель на пачке.',
  },
  {
    id: 'usda',
    short: 'USDA',
    title: 'FoodData Central, SR Legacy',
    org: 'Министерство сельского хозяйства США (USDA)',
    url: 'https://fdc.nal.usda.gov/download-datasets',
    date: 'апрель 2018',
    checked: CHECKED,
    what: 'Фолаты в продуктах (в открытой базе ФИЦ питания их нет). Лицензия CC0.',
  },
  {
    id: 'ion',
    short: 'ФИЦ питания',
    title: 'Химический состав пищевых продуктов, используемых в Российской Федерации',
    org: 'ФИЦ питания и биотехнологии',
    url: 'http://web.ion.ru/food/FD_tree_grid.aspx',
    date: 'база онлайн',
    checked: CHECKED,
    what: 'Белок, кальций, железо, энергия на 100 г съедобной части.',
  },
  {
    id: 'who-salt',
    short: 'ВОЗ',
    title: 'Fortification of food-grade salt with iodine for the prevention and control of iodine deficiency disorders',
    org: 'ВОЗ',
    url: 'https://www.who.int/publications/i/item/9789241507929',
    date: '2014',
    checked: CHECKED,
    what: 'Йодированная соль: 20–40 мг йода на 1 кг соли.',
  },
  {
    id: 'who-iron',
    short: 'ВОЗ',
    title: 'Daily iron and folic acid supplementation during pregnancy (eLENA)',
    org: 'ВОЗ',
    url: 'https://www.who.int/tools/elena/interventions/daily-iron-pregnancy',
    date: '26.07.2024',
    checked: CHECKED,
    what: 'Беременным рекомендован ежедневный приём железа и фолиевой кислоты. Препараты назначает врач.',
  },
  {
    id: 'kr-pregnancy',
    short: 'Минздрав',
    title: 'Клинические рекомендации «Нормальная беременность», приложение В «Информация для пациентов»',
    org: 'Минздрав России',
    url: 'https://legalacts.ru/doc/klinicheskie-rekomendatsii-normalnaja-beremennost-utv-minzdravom-rossii_1/',
    date: '2020',
    checked: CHECKED,
    what: 'Жалобы, при которых беременной нужно обратиться к врачу.',
  },
  {
    id: 'who-postnatal',
    short: 'ВОЗ',
    title: 'Рекомендации ВОЗ по оказанию помощи матерям и новорождённым для формирования позитивного послеродового опыта',
    org: 'ВОЗ',
    url: 'https://www.who.int/ru/publications/i/item/9789240045989',
    date: '2022',
    checked: CHECKED,
    what: 'Рекомендация 25: опасные признаки у новорождённого.',
  },
  {
    id: 'who-life',
    short: 'ВОЗ',
    title: 'Ваша жизнь, ваше здоровье: беременность, роды и послеродовой период',
    org: 'ВОЗ',
    url: 'https://www.who.int/ru/tools/your-life-your-health/life-phase/pregnancy--birth-and-after-childbirth',
    date: '30.09.2022',
    checked: CHECKED,
    what: 'Тревожные признаки после родов и общая формулировка о помощи при тоске и бессилии.',
  },
  {
    id: 'who-child',
    short: 'ВОЗ',
    title: 'Ваша жизнь, ваше здоровье: получение медицинской помощи новорождёнными и детьми до 5 лет',
    org: 'ВОЗ',
    url: 'https://www.who.int/ru/tools/your-life-your-health/life-phase/newborns-and-children-under-5-years/getting-the-health-services-you-need-newborns-and-children-under-5-years',
    date: '30.09.2022',
    checked: CHECKED,
    what: 'Тревожные признаки у ребёнка: снижение аппетита, малое потребление жидкости, низкая активность.',
  },
  {
    id: 'x5-restrictions',
    short: 'X5',
    title: 'Магазины, где временно не принимают сертификаты',
    org: 'X5, «Пятёрочка»',
    url: 'https://5d.5ka.ru/discovery-core/documents/ts5/certificate_restrictions.pdf',
    date: 'обновляется X5',
    checked: CHECKED,
    what: 'Официальный список адресов. Мы его не копируем: он меняется, и ссылка всегда ведёт на свежий.',
  },
  {
    id: 'school',
    short: '«Пятёрочка»',
    title: '«Школа питания для беременных» («Пятёрочка» и ПИМУ Минздрава России)',
    org: '«Пятёрочка», ПИМУ',
    url: 'https://xn--80adk2ars2a3a.xn--p1ai/news/pomosh-beremennym-5-milionov-pyaterochka',
    date: 'октябрь 2026',
    checked: CHECKED,
    what: 'Бесплатная онлайн-школа: шесть модулей о питании в беременность.',
  },
];

export const sourceById = (id: string): Source => {
  const s = SOURCES.find((x) => x.id === id);
  if (!s) throw new Error('нет источника ' + id);
  return s;
};
