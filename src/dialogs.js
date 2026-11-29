// Тұрғындармен әңгіме: әр сөйлем — дереккөзден (жақшада). Тұрғындар — кейіпкерлер, сөздері — ғылыми деректің қарапайым айтылуы.
export const TALKERS = {
  seller: { at: [17, -6.4], name: { kk: 'Сатушы', ru: 'Торговец', en: 'Trader' }, lines: [
    { kk: 'Саған сәлем, шәкірт! Менің дүкенім — хананың аркалы тауашасында, тура көшеге қарайды.', ru: 'Мир тебе, шакирд! Моя лавка — в арочной нише ханаки, прямо на улицу.', en: 'Peace be with you, student! My shop is in an arched niche of the khanaka, right on the street.', src: 'S16, с. 103' },
    { kk: 'Ақ фонда көк өрнекті тостағандар — XVI ғасырдың ыдысы. Бірақ біз нақты не сатқанымызды ғалымдар білмейді — бұл болжам.', ru: 'Чаши с синим узором по белому — посуда XVI века. Но что именно мы продавали, учёные не знают — это гипотеза.', en: 'Bowls with blue patterns on white are 16th-century ware. But scholars do not know exactly what we sold — that is a hypothesis.', src: 'S16, с. 96, 100' },
  ] },
  smith: { at: [49, -6.4], name: { kk: 'Шебер', ru: 'Мастер-медник', en: 'Coppersmith' }, lines: [
    { kk: 'Қабырғаның арғы жағында қарахана бар: мыс, қола, темір балқытамыз. Тоғыз ошақ, тигельдері 6–7 см.', ru: 'За стеной — кархана: плавим медь, бронзу и железо. Девять очагов, тигли по 6–7 см.', en: 'Behind the wall is the karkhana: we smelt copper, bronze and iron. Nine hearths, crucibles 6–7 cm wide.', src: 'S16, с. 102–109' },
    { kk: 'Былғары мен мүйізді де өңдейміз.', ru: 'Ещё обрабатываем кожу и рог.', en: 'We also work leather and horn.', src: 'S16, с. 102–109' },
  ] },
  townsman: { at: [-20, -2], name: { kk: 'Қала тұрғыны', ru: 'Горожанин', en: 'Townsman' }, lines: [
    { kk: 'Бұл — Регистан, шамамен 100 × 50 м, күйдірілген кірпішпен төселген.', ru: 'Это Регистан — около 100 на 50 метров, вымощен жжёным кирпичом.', en: 'This is the Registan — about 100 by 50 metres, paved with baked brick.', src: 'S16, с. 94; R07e' },
    { kk: 'Қақпадан алаңға дейін 200 м. Көше кей жерде 10 м, алаң маңында 18 м-ге дейін кеңейеді.', ru: 'От ворот до площади — 200 м. Улица местами 10 м шириной, у площади расширяется до 18 м.', en: 'From the gate to the square is 200 m. The street is 10 m wide in places and widens to 18 m by the square.', src: 'S16, с. 94' },
  ] },
  friend: { at: [-18.6, -3], name: { kk: 'Көрші', ru: 'Сосед', en: 'Neighbour' }, lines: [
    { kk: 'Мешітті қазғанда еден астынан мыс теңгелердің 12 түйіні табылады — XVI ғасырдың қазынасы!', ru: 'Под полом мечети потом найдут клад — 12 узелков медных монет XVI века!', en: 'Under the mosque floor a hoard will be found — 12 bundles of 16th-century copper coins!', src: 'S16, с. 96' },
  ] },
  student: { at: [21, 8.5], name: { kk: 'Шәкірт', ru: 'Шакирд (студент)', en: 'Student' }, lines: [
    { kk: 'Мен хұжрада тұрамын: 3,20 × 2,75 м. Кіреберісте — жуынатын ташнау, бұрышта — камин.', ru: 'Я живу в худжре: 3,20 на 2,75 м. У входа — ташнау для омовения, в углу — камин.', en: 'I live in a hujra: 3.20 by 2.75 m. By the door is a tashnau for washing, a fireplace in the corner.', src: 'S16, с. 103–104, 111' },
    { kk: 'Медресе 1515 жылы салынып бітті. Мұнаралары ~15 м — оларды 1867 жылы Лерх көрген.', ru: 'Медресе достроено в 1515 году. Минареты ~15 м — их в 1867 году видел Лерх.', en: 'The madrasa was finished in 1515. Its minarets were ~15 m — Lerkh saw them in 1867.', src: 'Васифи; Лерх 1870' },
  ] },
  teacher: { at: [22.3, 9.7], name: { kk: 'Мүдәррис', ru: 'Мударрис (учитель)', en: 'Mudarris (teacher)' }, lines: [
    { kk: 'Біздің портал хананың порталына қарама-қарсы, бір осьте тұр — мұны «қош» деп атайды.', ru: 'Наш портал стоит напротив портала ханаки, на одной оси — это называют «кош».', en: 'Our portal faces the khanaka portal on one axis — this is called a "kosh".', src: 'S16, с. 101' },
  ] },
  kazakh: { at: [258, -20], name: { kk: 'Қазақ малшы', ru: 'Казах-пастух', en: 'Kazakh herder' }, lines: [
    { kk: 'Біздің үйлер үлкен дөңгелектерге қойылған, оларды түйе мен жылқы сүйрейді.', ru: 'Наши дома поставлены на большие колёса, их везут верблюды и лошади.', en: 'Our homes stand on big wheels; camels and horses pull them.', src: 'Рұзбихан, с. 94' },
    { kk: 'Киіз үйді былай тігеміз: есік жақтауы → кереге → бақанмен шаңырақ → уықтар → басқұр → туырлық → үзік → түндік.', ru: 'Юрту ставим так: дверная рама → кереге → шаңырақ на бақане → уыки → басқұр → туырлық → үзік → түндік.', en: 'We raise the yurt like this: door frame → kerege → shanyrak on a pole → uyks → baskur → tuyrlyk → uzik → tundik.', src: 'Мұқанов 1981, с. 39–41' },
    { kk: 'Рұзбихан қаланың оры «қазақтарды кіргізбейді» деп жазды. 1509 жылы біз осы жерде, қабырға түбінде тұрмыз.', ru: 'Рузбихан писал, что ров «не пускает казахов». В 1509 году мы стоим здесь, под стенами.', en: 'Ruzbihan wrote that the moat "keeps the Kazakhs out". In 1509 we are camped right here by the walls.', src: 'Рұзбихан, с. 140' },
  ] },
  elder: { at: [259.4, -21], name: { kk: 'Ақсақал', ru: 'Аксакал', en: 'Elder' }, lines: [
    { kk: 'Шеберлеріміз сәнді тахталар мен ғажайып өрнекті түрлі түсті киіздер жасайды.', ru: 'Наши мастера делают украшенные тахты и разноцветные войлоки с необычайными узорами.', en: 'Our craftsmen make decorated takhtas and many-coloured felts with extraordinary patterns.', src: 'Рұзбихан, с. 128' },
    { kk: 'Асық ойнағың келе ме? Асықтар қазбада көп табылады — ережені атамыздан білеміз.', ru: 'Сыграем в асыки? Бараньи асыки часто находят в раскопках — а правила мы знаем от дедов.', en: 'Fancy a game of asyks? Sheep knucklebones are found in excavations — the rules come from our grandfathers.', src: 'Шагирбаев 2021' },
  ] },
  driver: { at: [236, -3], name: { kk: 'Керуенші', ru: 'Караванщик', en: 'Caravan driver' }, lines: [
    { kk: 'Біздің түйелер — екі өркешті. Олардың сүйектері Отырар мен Күлтөбеде табылған.', ru: 'Наши верблюды — двугорбые. Их кости находят в Отраре и Культобе.', en: 'Our camels are Bactrians. Their bones are found at Otrar and Kultobe.', src: 'Шагирбаев 2021' },
    { kk: 'Қақпаның дәлізі 20–25 м, бұрын өзен тасымен төселген.', ru: 'Проезд ворот — 20–25 м, раньше был мощён речным булыжником.', en: 'The gate passage is 20–25 m long and was once paved with river cobbles.', src: 'R05g; R06g' },
  ] },
};
