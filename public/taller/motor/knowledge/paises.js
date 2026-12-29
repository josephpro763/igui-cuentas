// Países: nombre | nombre en inglés | gentilicio | capital | continente | bandera
// La bandera se describe con órdenes cortas (las dibuja src/library/flags.js):
//   h/v colores y pesos: franjas · f fondo · t triángulo del asta · + cruz · n cruz nórdica · x aspa · o disco · * estrella (*7: puntas)
//   c media luna · r rectángulo · p polígono · g rejilla de estrellas · a corro de estrellas · d diagonal · u bandera británica · e emblema
// Colores: r rojo, R granate, b azul, B marino, c celeste, g verde, G verde oscuro, y amarillo, w blanco, k negro, o naranja, m marrón
export const PAISES = `
España|Spain|español, española|Madrid|Europa|h r y2 r;e escudo .5 .5 .3
Francia|France|francés, francesa|París, Paris|Europa|v b w r
Italia|Italy|italiano, italiana|Roma, Rome|Europa|v g w r
Alemania|Germany|alemán, alemana|Berlín, Berlin|Europa|h k r y
Portugal|Portugal|portugués, portuguesa|Lisboa, Lisbon|Europa|v g2 r3;o y .6 .5 .22;e escudo .6 .5 .26
Reino Unido, Gran Bretaña|United Kingdom, Great Britain, UK|británico, británica|Londres, London|Europa|u 0 0 1.5 1
Irlanda|Ireland|irlandés, irlandesa|Dublín, Dublin|Europa|v g w o
Bélgica|Belgium|belga|Bruselas, Brussels|Europa|v k y r
Países Bajos, Holanda|Netherlands, Holland|neerlandés, neerlandesa, holandés, holandesa|Ámsterdam, Amsterdam|Europa|h r w b
Luxemburgo|Luxembourg|luxemburgués, luxemburguesa|Luxemburgo|Europa|h r w c
Suiza|Switzerland|suizo, suiza|Berna, Bern|Europa|f r;r w .43 .39 .64 .22;r w .64 .18 .22 .64
Austria|Austria|austriaco, austriaca|Viena, Vienna|Europa|h r w r
Polonia|Poland|polaco, polaca|Varsovia, Warsaw|Europa|h w r
Chequia, República Checa|Czechia, Czech Republic|checo, checa|Praga, Prague|Europa|h w r;t b .75
Eslovaquia|Slovakia|eslovaco, eslovaca|Bratislava|Europa|h w b r;e cruzDoble .5 .5 .56
Hungría|Hungary|húngaro, húngara|Budapest|Europa|h r w g
Rumanía|Romania|rumano, rumana|Bucarest, Bucharest|Europa|v b y r
Bulgaria|Bulgaria|búlgaro, búlgara|Sofía, Sofia|Europa|h w g r
Grecia|Greece|griego, griega|Atenas, Athens|Europa|h b w b w b w b w b;r b 0 .444 .56 .556;r w 0 .667 .56 .111;r w .225 .444 .111 .556
Suecia|Sweden|sueco, sueca|Estocolmo, Stockholm|Europa|f b;n y .2
Noruega|Norway|noruego, noruega|Oslo|Europa|f r;n w .27;n B .13
Dinamarca|Denmark|danés, danesa|Copenhague, Copenhagen|Europa|f r;n w .15
Finlandia|Finland|finlandés, finlandesa|Helsinki|Europa|f w;n b .26
Islandia|Iceland|islandés, islandesa|Reikiavik, Reykjavik|Europa|f b;n w .25;n r .12
Rusia|Russia|ruso, rusa|Moscú, Moscow|Europa|h w b r
Ucrania|Ukraine|ucraniano, ucraniana|Kiev, Kyiv|Europa|h #2a78d8 y
Bielorrusia|Belarus|bielorruso, bielorrusa|Minsk|Europa|h r2 g;r w 0 0 .2 1;p r .1,1 .02,.85 .1,.7 .18,.85;p r .1,.66 .02,.5 .1,.34 .18,.5;p r .1,.3 .02,.15 .1,0 .18,.15
Lituania|Lithuania|lituano, lituana|Vilna, Vilnius|Europa|h y g r
Letonia|Latvia|letón, letona|Riga|Europa|h R2 w R2
Estonia|Estonia|estonio, estonia|Tallin, Tallinn|Europa|h #2f86d8 k w
Moldavia|Moldova|moldavo, moldava|Chisináu, Chisinau|Europa|v b y r;e aguila .75 .5 .42 m;e escudo .75 .48 .2
Serbia|Serbia|serbio, serbia|Belgrado, Belgrade|Europa|h r b w;e corona .54 .72 .2;e escudo .54 .48 .36
Croacia|Croatia|croata|Zagreb|Europa|h r w b;e ajedrez .75 .52 .4
Eslovenia|Slovenia|esloveno, eslovena|Liubliana, Ljubljana|Europa|h w b r;e montes .38 .68 .32
Bosnia y Herzegovina, Bosnia|Bosnia and Herzegovina, Bosnia|bosnio, bosnia|Sarajevo|Europa|f b;p y .42,1 1.28,1 1.28,.06;* w .36 .94 .06;* w .5 .8 .06;* w .64 .66 .06;* w .78 .51 .06;* w .92 .36 .06;* w 1.06 .21 .06;* w 1.2 .07 .06
Montenegro|Montenegro|montenegrino, montenegrina|Podgorica|Europa|f y;r r .05 .05 1.4 .9;e aguila .75 .5 .62 y;e escudo .75 .48 .22
Macedonia del Norte, Macedonia|North Macedonia|macedonio, macedonia|Skopie, Skopje|Europa|f r;p y .75,.5 .62,1 .88,1;p y .75,.5 .62,0 .88,0;p y .75,.5 0,.62 0,.38;p y .75,.5 1.5,.62 1.5,.38;p y .75,.5 0,1 .24,1;p y .75,.5 1.26,1 1.5,1;p y .75,.5 0,0 .24,0;p y .75,.5 1.26,0 1.5,0;o r .75 .5 .2;o y .75 .5 .16
Albania|Albania|albanés, albanesa|Tirana|Europa|f r;e aguila2 .75 .5 .72 k
Kosovo|Kosovo|kosovar|Pristina|Europa|f b;e mancha .75 .42 .44 y;* w .45 .8 .05;* w .57 .85 .05;* w .69 .87 .05;* w .81 .87 .05;* w .93 .85 .05;* w 1.05 .8 .05
Malta|Malta|maltés, maltesa|La Valeta, Valletta|Europa|v w r;r #9aa2b0 .16 .72 .22 .07;r #9aa2b0 .235 .645 .07 .22
Chipre|Cyprus|chipriota|Nicosia|Europa|f w;e mancha .75 .6 .5 o;e rama .75 .28 .4 g
Andorra|Andorra|andorrano, andorrana|Andorra la Vieja, Andorra la Vella|Europa|v b y r;e escudo .75 .5 .34
Mónaco|Monaco|monegasco, monegasca|Mónaco|Europa|h r w
Liechtenstein|Liechtenstein|liechtensteiniano, liechtensteiniana|Vaduz|Europa|h b r;e corona .4 .74 .28
San Marino|San Marino|sanmarinense|San Marino|Europa|h w c;e escudo .75 .5 .32;e corona .75 .74 .2
Vaticano, Ciudad del Vaticano|Vatican, Vatican City|vaticano, vaticana|Ciudad del Vaticano|Europa|v y w;e llaves 1.12 .5 .5
Turquía|Turkey|turco, turca|Ankara|Asia|f r;c w .5 .5 .26 .21 .06;* w .78 .5 .12
Georgia|Georgia|georgiano, georgiana|Tiflis, Tbilisi|Asia|f w;+ r .2;e cruz .33 .78 .2 r;e cruz 1.17 .78 .2 r;e cruz .33 .22 .2 r;e cruz 1.17 .22 .2 r
Armenia|Armenia|armenio, armenia|Ereván, Yerevan|Asia|h r b o
Azerbaiyán|Azerbaijan|azerbaiyano, azerbaiyana|Bakú, Baku|Asia|h c r g;c w .7 .5 .14 .115 .035;*8 w .85 .5 .08
México|Mexico|mexicano, mexicana|Ciudad de México, Mexico City|América|v g w r;e aguila .75 .52 .3 m;e rama .75 .36 .24 g
Estados Unidos, EEUU, Estados Unidos de América|United States, USA, United States of America, America|estadounidense|Washington|América|h r w r w r w r w r w r w r;r B 0 .46 .64 .54;g w .05 .52 .59 .94 6 5 .035
Canadá|Canada|canadiense|Ottawa|América|v r w2 r;e hoja .75 .5 .66 r
Argentina|Argentina|argentino, argentina|Buenos Aires|América|h c w c;e sol .75 .5 .3 y
Brasil|Brazil|brasileño, brasileña|Brasilia|América|f g;p y .08,.5 .75,.08 1.42,.5 .75,.92;o b .75 .5 .25;p w .505,.55 .52,.6 .75,.57 .98,.42 .97,.37 .75,.5;g w .62 .3 .88 .42 4 2 .022
Chile|Chile|chileno, chilena|Santiago de Chile, Santiago|América|h w r;r b 0 .5 .5 .5;* w .25 .75 .15
Colombia|Colombia|colombiano, colombiana|Bogotá, Bogota|América|h y2 b r
Venezuela|Venezuela|venezolano, venezolana|Caracas|América|h y b r;* w .47 .43 .045;* w .53 .52 .045;* w .61 .59 .045;* w .7 .62 .045;* w .8 .62 .045;* w .89 .59 .045;* w .97 .52 .045;* w 1.03 .43 .045
Ecuador|Ecuador|ecuatoriano, ecuatoriana|Quito|América|h y2 b r;e escudo .75 .5 .3;e aguila .75 .7 .26 m
Perú|Peru|peruano, peruana|Lima|América|v r w r
Bolivia|Bolivia|boliviano, boliviana|Sucre, La Paz|América|h r y g;e escudo .75 .5 .28
Paraguay|Paraguay|paraguayo, paraguaya|Asunción|América|h r w b;o g .75 .5 .15;o w .75 .5 .115;* y .75 .5 .07
Uruguay|Uruguay|uruguayo, uruguaya|Montevideo|América|h w b w b w b w b w;r w 0 .444 .56 .556;e sol .28 .72 .4 y
Cuba|Cuba|cubano, cubana|La Habana, Havana|América|h b w b w b;t r .87;* w .29 .5 .16
República Dominicana|Dominican Republic|dominicano, dominicana|Santo Domingo|América|f w;r b 0 .59 .6 .41;r r .9 .59 .6 .41;r r 0 0 .6 .41;r b .9 0 .6 .41;e escudo .75 .5 .22
Puerto Rico|Puerto Rico|puertorriqueño, puertorriqueña|San Juan|América|h r w r w r;t #2a78d8 .87;* w .29 .5 .16
Guatemala|Guatemala|guatemalteco, guatemalteca|Ciudad de Guatemala, Guatemala City|América|v c w c;e aguila .75 .56 .24 g;e rama .75 .38 .26 g
Honduras|Honduras|hondureño, hondureña|Tegucigalpa|América|h c w c;* c .75 .5 .055;* c .58 .58 .055;* c .92 .58 .055;* c .58 .42 .055;* c .92 .42 .055
El Salvador|El Salvador|salvadoreño, salvadoreña|San Salvador|América|h b w b;e rama .75 .45 .26 g;p y .75,.62 .65,.43 .85,.43
Nicaragua|Nicaragua|nicaragüense|Managua|América|h c w c;p y .75,.63 .62,.41 .88,.41;p c .75,.59 .66,.43 .84,.43
Costa Rica|Costa Rica|costarricense|San José|América|h b w r2 w b
Panamá|Panama|panameño, panameña|Ciudad de Panamá, Panama City|América|f w;r r .75 .5 .75 .5;r b 0 0 .75 .5;* b .375 .75 .14;* r 1.125 .25 .14
Haití|Haiti|haitiano, haitiana|Puerto Príncipe, Port-au-Prince|América|h b r;r w .55 .36 .4 .28;e rama .75 .44 .2 g
Jamaica|Jamaica|jamaicano, jamaicana|Kingston|América|f g;p k 0,0 .75,.5 0,1;p k 1.5,0 .75,.5 1.5,1;x y .17
Trinidad y Tobago|Trinidad and Tobago|trinitense|Puerto España, Port of Spain|América|f r;d w 0 1 1.5 0 .3;d k 0 1 1.5 0 .2
Bahamas|Bahamas|bahameño, bahameña|Nasáu, Nassau|América|h c y c;t k .7
Barbados|Barbados|barbadense|Bridgetown|América|v b y b;e tridente .75 .5 .5 k
Belice|Belize|beliceño, beliceña|Belmopán, Belmopan|América|h r b8 r;o w .75 .5 .3;e rama .75 .42 .4 g;e arbol .75 .54 .3
Guyana|Guyana|guyanés, guyanesa|Georgetown|América|f g;p w 0,0 1.5,.5 0,1;p y 0,.04 1.4,.5 0,.96;p k 0,0 .75,.5 0,1;p r 0,.05 .66,.5 0,.95
Surinam|Suriname|surinamés, surinamesa|Paramaribo|América|h g2 w r4 w g2;* y .75 .5 .18
Granada|Grenada|granadino, granadina|Saint George|América|f r;p y .1,.1 .75,.5 .1,.9;p y 1.4,.1 .75,.5 1.4,.9;p g .1,.1 .75,.5 1.4,.1;p g .1,.9 .75,.5 1.4,.9;p y .1,.1 .75,.5 .1,.9;p y 1.4,.1 .75,.5 1.4,.9;o r .75 .5 .14;* y .75 .5 .12;a y .75 .5 .01 1 .01
Santa Lucía|Saint Lucia|santalucense|Castries|América|f c;p w .75,.92 .42,.12 1.08,.12;p k .75,.8 .47,.12 1.03,.12;p y .75,.46 .42,.12 1.08,.12
San Vicente y las Granadinas|Saint Vincent and the Grenadines|sanvicentino, sanvicentina|Kingstown|América|v b y2 g;p g .6,.72 .5,.54 .6,.36 .7,.54;p g .9,.72 .8,.54 .9,.36 1,.54;p g .75,.46 .65,.28 .75,.1 .85,.28
Dominica|Dominica|dominiqués, dominiquesa|Roseau|América|f g;r y .6 0 .09 1;r k .69 0 .09 1;r w .78 0 .09 1;r y 0 .59 1.5 .07;r k 0 .5 1.5 .09;r w 0 .42 1.5 .08;o r .75 .5 .24;a y .75 .5 .19 10 .03;e aguila .75 .5 .22 G
San Cristóbal y Nieves|Saint Kitts and Nevis|sancristobaleño, sancristobaleña|Basseterre|América|p g 0,0 1.5,1 0,1;p r 0,0 1.5,1 1.5,0;d y 0 0 1.5 1 .36;d k 0 0 1.5 1 .27;* w .5 .34 .1;* w 1 .67 .1
Antigua y Barbuda|Antigua and Barbuda|antiguano, antiguana|Saint John|América|f r;p k 0,1 1.5,1 .75,0;p b .26,.66 1.24,.66 .75,0;p w .5,.33 1,.33 .75,0;e sol .75 .66 .4 y
Groenlandia|Greenland|groenlandés, groenlandesa|Nuuk|América|h w r;o w .56 .5 .32;m r .56 .5 .32
Marruecos|Morocco|marroquí|Rabat|África|f r;e pentagrama .75 .5 .44 g
Argelia|Algeria|argelino, argelina|Argel, Algiers|África|v g w;c r .75 .5 .26 .21 .07;* r .86 .5 .12
Túnez|Tunisia|tunecino, tunecina|Túnez|África|f r;o w .75 .5 .28;c r .75 .5 .2 .16 .05;* r .8 .5 .1
Libia|Libya|libio, libia|Trípoli, Tripoli|África|h r k2 g;c w .72 .5 .14 .115 .04;* w .83 .5 .07
Egipto|Egypt|egipcio, egipcia|El Cairo, Cairo|África|h r w k;e aguila .75 .5 .26 #d8a02a
Sudán|Sudan|sudanés, sudanesa|Jartum, Khartoum|África|h r w k;t g .5
Sudán del Sur|South Sudan|sursudanés, sursudanesa|Yuba, Juba|África|h k6 w r6 w g6;t b .8;* y .27 .5 .15
Etiopía|Ethiopia|etíope|Adís Abeba, Addis Ababa|África|h g y r;o b .75 .5 .26;e pentagrama .75 .5 .4 y
Eritrea|Eritrea|eritreo, eritrea|Asmara|África|p g 0,1 1.5,.5 1.5,1;p c 0,0 1.5,.5 1.5,0;p r 0,0 1.5,.5 0,1;e rama .42 .46 .4 y
Yibuti|Djibouti|yibutiano, yibutiana|Yibuti|África|h c g;t w .87;* r .28 .5 .13
Somalia|Somalia|somalí|Mogadiscio, Mogadishu|África|f c;* w .75 .5 .24
Kenia|Kenya|keniano, keniana|Nairobi|África|h k6 w r6 w g6;e lanza .75 .5 .66
Uganda|Uganda|ugandés, ugandesa|Kampala|África|h k y r k y r;o w .75 .5 .17;e aguila .75 .5 .2 k
Tanzania|Tanzania|tanzano, tanzana|Dodoma|África|p g 0,0 1.5,1 0,1;p c 0,0 1.5,1 1.5,0;d y 0 0 1.5 1 .36;d k 0 0 1.5 1 .26
Ruanda|Rwanda|ruandés, ruandesa|Kigali|África|h c2 y g;e sol 1.22 .78 .28 y
Burundi|Burundi|burundés, burundesa|Gitega|África|f r;p g 0,0 .75,.5 0,1;p g 1.5,0 .75,.5 1.5,1;x w .16;o w .75 .5 .28;*6 r .75 .62 .07;*6 r .65 .43 .07;*6 r .85 .43 .07
República Democrática del Congo|Democratic Republic of the Congo, DR Congo|congoleño, congoleña|Kinsasa, Kinshasa|África|f c;d y 0 0 1.5 1 .32;d r 0 0 1.5 1 .22;* y .26 .78 .17
Congo, República del Congo|Congo, Republic of the Congo|congoleño, congoleña|Brazzaville|África|p g 0,0 1.5,1 0,1;p r 0,0 1.5,1 1.5,0;d y 0 0 1.5 1 .36
Gabón|Gabon|gabonés, gabonesa|Libreville|África|h g y b
Camerún|Cameroon|camerunés, camerunesa|Yaundé, Yaounde|África|v g r y;* y .75 .5 .15
Guinea Ecuatorial|Equatorial Guinea|ecuatoguineano, ecuatoguineana|Malabo|África|h g w r;t b .38;e escudo .82 .5 .24
Santo Tomé y Príncipe|Sao Tome and Principe|santotomense|Santo Tomé, Sao Tome|África|h g y1.4 g;t r .5;* k .72 .5 .14;* k 1.12 .5 .14
Nigeria|Nigeria|nigeriano, nigeriana|Abuya, Abuja|África|v g w g
Níger|Niger|nigerino, nigerina|Niamey|África|h o w g;o o .75 .5 .13
Chad|Chad|chadiano, chadiana|Yamena, N'Djamena|África|v B y r
Mali, Malí|Mali|maliense|Bamako|África|v g y r
Burkina Faso|Burkina Faso|burkinés, burkinesa|Uagadugú, Ouagadougou|África|h r g;* y .75 .5 .2
Senegal|Senegal|senegalés, senegalesa|Dakar|África|v g y r;* g .75 .5 .16
Gambia|Gambia|gambiano, gambiana|Banjul|África|h r6 w b4 w g6
Guinea|Guinea|guineano, guineana|Conakri, Conakry|África|v r y g
Guinea-Bisáu, Guinea Bissau|Guinea-Bissau|guineano, guineana|Bisáu, Bissau|África|h y g;r r 0 0 .5 1;* k .25 .5 .15
Sierra Leona|Sierra Leone|sierraleonés, sierraleonesa|Freetown|África|h g w #2a78d8
Liberia|Liberia|liberiano, liberiana|Monrovia|África|h r w r w r w r w r w r;r B 0 .545 .5 .455;* w .25 .77 .16
Costa de Marfil|Ivory Coast|marfileño, marfileña|Yamusukro, Yamoussoukro|África|v o w g
Ghana|Ghana|ghanés, ghanesa|Acra, Accra|África|h r y g;* k .75 .5 .17
Togo|Togo|togolés, togolesa|Lomé, Lome|África|h g y g y g;r r 0 .4 .6 .6;* w .3 .7 .18
Benín|Benin|beninés, beninesa|Porto Novo, Porto-Novo|África|h y r;r g 0 0 .6 1
Cabo Verde|Cape Verde|caboverdiano, caboverdiana|Praia|África|h b6 w r w b3;a y .56 .36 .24 10 .05
Mauritania|Mauritania|mauritano, mauritana|Nuakchot, Nouakchott|África|h r g4 r;c y .75 .6 .27 .25 0 .1;* y .75 .68 .1
Sudáfrica|South Africa|sudafricano, sudafricana|Pretoria|África|h r b;p w 0,1 .17,1 .84,.7 1.5,.7 1.5,.3 .84,.3 .17,0 0,0;p g 0,1 .06,1 .8,.63 1.5,.63 1.5,.37 .8,.37 .06,0 0,0;p y 0,.84 .5,.5 0,.16;p k 0,.75 .38,.5 0,.25
Namibia|Namibia|namibio, namibia|Windhoek|África|p b 0,0 1.5,1 0,1;p g 0,0 1.5,1 1.5,0;d w 0 0 1.5 1 .36;d r 0 0 1.5 1 .26;e sol .32 .74 .34 y
Botsuana|Botswana|botsuano, botsuana|Gaborone|África|h c4 w k2 w c4
Zimbabue|Zimbabwe|zimbabuense|Harare|África|h g y r k r y g;t w .6;* r .2 .5 .15;e aguila .2 .52 .18 y
Zambia|Zambia|zambiano, zambiana|Lusaka|África|f g;r r 1.02 0 .16 .6;r k 1.18 0 .16 .6;r o 1.34 0 .16 .6;e aguila 1.26 .78 .32 o
Malaui|Malawi|malauí|Lilongüe, Lilongwe|África|h k r g;e solMedio .75 .67 .4 r
Mozambique|Mozambique|mozambiqueño, mozambiqueña|Maputo|África|h g5 w k5 w y5;t r .6;* y .2 .5 .16
Angola|Angola|angoleño, angoleña|Luanda|África|h r k;e engranaje .75 .5 .36 y;* y .72 .56 .08
Lesoto|Lesotho|lesotense|Maseru|África|h b3 w4 g3;p k .75,.66 .6,.42 .9,.42;r k .73 .64 .04 .07
Esuatini, Suazilandia|Eswatini, Swaziland|suazi|Mbabane|África|h b3 y r8 y b3;e lanza .75 .5 .5
Madagascar|Madagascar|malgache|Antananarivo|África|h r g;r w 0 0 .5 1
Mauricio|Mauritius|mauriciano, mauriciana|Port Louis|África|h r b y g
Seychelles|Seychelles|seychellense|Victoria|África|p b 0,0 0,1 .5,1;p y 0,0 .5,1 1,1;p r 0,0 1,1 1.5,1 1.5,.67;p w 0,0 1.5,.67 1.5,.33;p g 0,0 1.5,.33 1.5,0
Comoras|Comoros|comorense|Moroni|África|h y w r b;t g .75;c w .22 .5 .2 .17 .06;* w .33 .64 .04;* w .33 .55 .04;* w .33 .45 .04;* w .33 .36 .04
China|China|chino, china|Pekín, Beijing|Asia|f r;* y .25 .75 .16;* y .5 .9 .055;* y .6 .79 .055;* y .6 .65 .055;* y .5 .55 .055
Japón|Japan|japonés, japonesa|Tokio, Tokyo|Asia|f w;o r .75 .5 .3
Corea del Sur, Corea|South Korea, Korea|coreano, coreana, surcoreano, surcoreana|Seúl, Seoul|Asia|f w;e taegeuk .75 .5 .5;e trigrama .34 .76 .22 34 0;e trigrama 1.16 .24 .22 34 7;e trigrama 1.16 .76 .22 -34 2;e trigrama .34 .24 .22 -34 5
Corea del Norte|North Korea|norcoreano, norcoreana|Pionyang, Pyongyang|Asia|h b3 w r11 w b3;o w .52 .5 .21;* r .52 .5 .2
Taiwán|Taiwan|taiwanés, taiwanesa|Taipéi, Taipei|Asia|f r;r b 0 .5 .75 .5;*12 w .375 .75 .2;o b .375 .75 .11;o w .375 .75 .095
Mongolia|Mongolia|mongol, mongola|Ulán Bator, Ulaanbaatar|Asia|v r b r;e llama .25 .72 .16 y;o y .25 .58 .06;r y .13 .2 .05 .32;r y .32 .2 .05 .32;o y .25 .37 .06
Vietnam|Vietnam|vietnamita|Hanói, Hanoi|Asia|f r;* y .75 .5 .3
Laos|Laos|laosiano, laosiana|Vientián, Vientiane|Asia|h r b2 r;o w .75 .5 .2
Camboya|Cambodia|camboyano, camboyana|Nom Pen, Phnom Penh|Asia|h b r2 b;e templo .75 .48 .44 w
Tailandia|Thailand|tailandés, tailandesa|Bangkok|Asia|h r w b2 w r
Myanmar, Birmania|Myanmar, Burma|birmano, birmana|Naipyidó, Naypyidaw|Asia|h y g r;* w .75 .48 .34
Malasia|Malaysia|malayo, malaya|Kuala Lumpur|Asia|h r w r w r w r w r w r w r w;r B 0 .43 .75 .57;c y .32 .715 .19 .165 .05;*14 y .5 .715 .13
Singapur|Singapore|singapurense|Singapur|Asia|h r w;c w .32 .75 .17 .15 .05;a w .47 .74 .08 5 .04
Indonesia|Indonesia|indonesio, indonesia|Yakarta, Jakarta|Asia|h r w
Filipinas|Philippines|filipino, filipina|Manila|Asia|h b r;t w .87;e sol .3 .5 .34 y;* y .07 .88 .05;* y .07 .12 .05;* y .76 .5 .05
Brunéi|Brunei|bruneano, bruneana|Bandar Seri Begawan|Asia|f y;p w 0,1 0,.7 1.5,.14 1.5,.44;p k 0,.7 0,.5 1.5,0 1.5,.18;e tridente .75 .5 .5 r
Timor Oriental|East Timor, Timor-Leste|timorense|Dili|Asia|f r;t y .75;t k .5;* w .16 .5 .14
India|India|indio, india|Nueva Delhi, New Delhi|Asia|h o w g;e rueda .75 .5 .3 b
Pakistán|Pakistan|pakistaní|Islamabad|Asia|v w G3;c w .92 .48 .24 .21 .07 .05;* w 1.05 .66 .08
Bangladés, Bangladesh|Bangladesh|bangladesí|Daca, Dhaka|Asia|f G;o r .68 .5 .28
Nepal|Nepal|nepalí|Katmandú, Kathmandu|Asia|p b .1,0 1,0 .52,.44 1,.44 .1,1;p r .15,.05 .88,.05 .4,.49 .83,.49 .15,.92;*8 w .36 .62 .1;*12 w .38 .24 .13
Bután|Bhutan|butanés, butanesa|Timbu, Thimphu|Asia|p y 0,0 1.5,1 0,1;p o 0,0 1.5,1 1.5,0;e dragon .75 .5 .8 w
Sri Lanka|Sri Lanka|ceilanés, ceilanesa|Colombo|Asia|f y;r g .06 .08 .18 .84;r o .24 .08 .18 .84;r R .5 .08 .94 .84;e leon .96 .5 .56 y
Maldivas|Maldives|maldivo, maldiva|Malé, Male|Asia|f r;r g .32 .24 .86 .52;c w .8 .5 .17 .15 -.06
Afganistán|Afghanistan|afgano, afgana|Kabul|Asia|v k r g;e templo .75 .5 .3 w;e rama .75 .46 .46 w
Irán|Iran|iraní|Teherán, Tehran|Asia|h g w r;e llama .75 .5 .22 r
Irak|Iraq|iraquí|Bagdad, Baghdad|Asia|h r w k;e letras .75 .5 .5 g
Siria|Syria|sirio, siria|Damasco, Damascus|Asia|h g w k;* r .4 .5 .1;* r .75 .5 .1;* r 1.1 .5 .1
Líbano|Lebanon|libanés, libanesa|Beirut|Asia|h r w2 r;e cedro .75 .5 .46
Israel|Israel|israelí|Jerusalén, Jerusalem|Asia|f w;r b 0 .8 1.5 .11;r b 0 .09 1.5 .11;e david .75 .5 .42 b
Palestina|Palestine|palestino, palestina|Ramala, Ramallah|Asia|h k w g;t r .5
Jordania|Jordan|jordano, jordana|Amán, Amman|Asia|h k w g;t r .75;*7 w .25 .5 .08
Arabia Saudí, Arabia Saudita|Saudi Arabia|saudí|Riad, Riyadh|Asia|f G;e letras .75 .62 .74 w;r w .36 .3 .74 .035;r w .98 .26 .03 .11
Yemen|Yemen|yemení|Saná, Sanaa|Asia|h r w k
Omán|Oman|omaní|Mascate, Muscat|Asia|h w r g;r r 0 0 .4 1;e cruz .2 .84 .2 w
Emiratos Árabes Unidos, Emiratos Árabes|United Arab Emirates, UAE|emiratí|Abu Dabi, Abu Dhabi|Asia|h g w k;r r 0 0 .38 1
Catar|Qatar|catarí|Doha|Asia|f R;e sierra .5 9 w
Baréin|Bahrain|bareiní|Manama|Asia|f r;e sierra .5 5 w
Kuwait|Kuwait|kuwaití|Kuwait|Asia|h g w r;p k 0,0 .38,.333 .38,.667 0,1
Kazajistán|Kazakhstan|kazajo, kazaja|Astaná, Astana|Asia|f #1fb0c8;e sol .75 .58 .5 y;e aguila .75 .36 .4 y;r y .06 .08 .06 .84
Uzbekistán|Uzbekistan|uzbeko, uzbeka|Taskent, Tashkent|Asia|h c9 r w9 r g9;c w .22 .83 .12 .105 .035;g w .42 .76 .76 .92 4 2 .035
Turkmenistán|Turkmenistan|turcomano, turcomana|Asjabad, Ashgabat|Asia|f G;r R .18 0 .24 1;*8 y .3 .82 .09;*8 y .3 .5 .09;*8 y .3 .18 .09;c w .66 .76 .12 .1 .04 .02;g w .74 .68 .86 .86 2 2 .03
Kirguistán|Kyrgyzstan|kirguís|Biskek, Bishkek|Asia|f r;e sol .75 .5 .62 y;o r .75 .5 .13;o y .75 .5 .1
Tayikistán|Tajikistan|tayiko, tayika|Dusambé, Dushanbe|Asia|h r2 w3 g2;e corona .75 .46 .24;a y .75 .47 .17 7 .025
Australia|Australia|australiano, australiana|Camberra, Canberra|Oceanía|f B;u 0 .5 .75 .5;*7 w .375 .22 .13;*7 w 1.12 .84 .065;*7 w .96 .56 .065;*7 w 1.3 .62 .065;*7 w 1.12 .18 .065;* w 1.22 .44 .04
Nueva Zelanda|New Zealand|neozelandés, neozelandesa|Wellington|Oceanía|f B;u 0 .5 .75 .5;* w 1.12 .82 .09;* r 1.12 .82 .06;* w .97 .58 .09;* r .97 .58 .06;* w 1.27 .62 .08;* r 1.27 .62 .055;* w 1.12 .24 .1;* r 1.12 .24 .07
Fiyi|Fiji|fiyiano, fiyiana|Suva|Oceanía|f c;u 0 .5 .75 .5;e escudo 1.12 .5 .46
Papúa Nueva Guinea|Papua New Guinea|papú|Port Moresby|Oceanía|p k 0,0 1.5,0 0,1;p r 1.5,0 1.5,1 0,1;e aguila 1.06 .68 .46 y;* w .36 .5 .07;* w .24 .34 .07;* w .5 .34 .07;* w .36 .14 .07
Samoa|Samoa|samoano, samoana|Apia|Oceanía|f r;r b 0 .5 .75 .5;* w .37 .9 .07;* w .24 .76 .07;* w .5 .78 .07;* w .37 .6 .07;* w .43 .69 .04
Tonga|Tonga|tongano, tongana|Nukualofa|Oceanía|f r;r w 0 .5 .62 .5;r r .14 .69 .34 .12;r r .25 .58 .12 .34
Vanuatu|Vanuatu|vanuatuense|Port Vila|Oceanía|h r g;p k 0,0 .8,.5 0,1;p y 0,.92 .66,.5 0,.08 0,.0 .8,.46 1.5,.46 1.5,.54 .8,.54 0,1;c y .24 .5 .16 .11 0 .02
Islas Salomón|Solomon Islands|salomonense|Honiara|Oceanía|p b 0,0 1.5,1 0,1;p G 0,0 1.5,1 1.5,0;d y 0 0 1.5 1 .08;g w .1 .62 .46 .9 2 2 .06;* w .28 .76 .06
Kiribati|Kiribati|kiribatiano, kiribatiana|Tarawa|Oceanía|f r;e sol .75 .5 .5 y;e aguila .75 .82 .5 y;r b 0 .24 1.5 .1;r w 0 .19 1.5 .06;r b 0 .11 1.5 .08;r w 0 .06 1.5 .05;r b 0 0 1.5 .06
Tuvalu|Tuvalu|tuvaluano, tuvaluana|Funafuti|Oceanía|f c;u 0 .5 .75 .5;g y .92 .14 1.36 .86 3 3 .05
Nauru|Nauru|nauruano, nauruana|Yaren|Oceanía|f B;r y 0 .47 1.5 .06;*12 w .36 .24 .14
Palaos|Palau|palauano, palauana|Ngerulmud|Oceanía|f c;o y .66 .5 .28
Micronesia|Micronesia|micronesio, micronesia|Palikir|Oceanía|f c;* w .75 .8 .09;* w .75 .2 .09;* w .45 .5 .09;* w 1.05 .5 .09
Islas Marshall|Marshall Islands|marshalés, marshalesa|Majuro|Oceanía|f b;p o 0,.0 1.5,.86 1.5,1;p w 0,0 1.5,.68 1.5,.84;*24 w .36 .72 .2
`;
// Banderas que no son de un país
export const OTRAS = `
Unión Europea, Europa|European Union, EU, Europe|europeo, europea|Bruselas, Brussels|Europa|f b;a y .75 .5 .33 12 .065
Naciones Unidas, ONU|United Nations, UN||Nueva York, New York|Mundo|f #4a9ae0;e rama .75 .44 .62 w;o w .75 .54 .2;o #4a9ae0 .75 .54 .175;o w .75 .54 .12;o #4a9ae0 .75 .54 .1;r w .55 .53 .4 .02;r w .74 .34 .02 .4
Escocia|Scotland|escocés, escocesa|Edimburgo, Edinburgh|Europa|f #2a68b8;x w .2
Inglaterra|England|inglés, inglesa|Londres, London|Europa|f w;+ r .2
Gales|Wales|galés, galesa|Cardiff|Europa|h w g;e dragon .75 .5 .86 r
Hong Kong|Hong Kong|hongkonés, hongkonesa|Hong Kong|Asia|f r;e flor .75 .5 .54 w
Cataluña|Catalonia|catalán, catalana|Barcelona|Europa|h y r y r y r y r y
Andalucía|Andalusia|andaluz, andaluza|Sevilla, Seville|Europa|h g w g;e escudo .75 .5 .26
Galicia|Galicia|gallego, gallega|Santiago de Compostela|Europa|f w;d c 0 1 1.5 0 .26;e escudo .75 .5 .3
País Vasco, Euskadi|Basque Country|vasco, vasca|Vitoria|Europa|f r;x g .12;+ w .12
Comunidad Valenciana, Valencia|Valencia|valenciano, valenciana|Valencia|Europa|h y r y r y r y r y;r b 0 0 .4 1;r r .34 0 .06 1
Madrid|Community of Madrid|madrileño, madrileña|Madrid|Europa|f r;* w .39 .64 .09;* w .63 .64 .09;* w .87 .64 .09;* w 1.11 .64 .09;* w .51 .36 .09;* w .75 .36 .09;* w .99 .36 .09
Canarias, Islas Canarias|Canary Islands|canario, canaria|Las Palmas|Europa|v w b y;e escudo .75 .5 .3
Asturias|Asturias|asturiano, asturiana|Oviedo|Europa|f #2a88d8;e cruz .75 .5 .62 y
Aragón|Aragon|aragonés, aragonesa|Zaragoza|Europa|h y r y r y r y r y;e escudo .5 .5 .36
`;
// Banderas de colores o de uso: nombre | inglés | bandera
export const DE_USO = `
bandera arcoíris, bandera del orgullo|rainbow flag, pride flag|h #e8303a #ff8a1e #ffd52e #2f9a4a #2f5fd0 #8a3fae
bandera trans|trans flag|h #6fc8f0 #f5a8c0 w #f5a8c0 #6fc8f0
bandera blanca|white flag|f w
bandera pirata|pirate flag, jolly roger|f k;o w .75 .6 .2;r w .65 .34 .2 .16;o k .67 .6 .055;o k .83 .6 .055;p k .75,.52 .71,.44 .79,.44;r k .7 .34 .015 .09;r k .785 .34 .015 .09;d w .4 .1 1.1 .36 .07;d w 1.1 .1 .4 .36 .07
bandera de meta, bandera de cuadros|checkered flag, finish flag|e damero 1.5 6 k
bandera roja|red flag|f r
bandera olímpica|olympic flag|f w;e aro .4 .56 .2 b;e aro .75 .56 .2 k;e aro 1.1 .56 .2 r;e aro .575 .42 .2 y;e aro .925 .42 .2 g
`;
const partir = (t) => t.trim().split('\n').map((l) => l.split('|'));
const lista = (x) => x.split(',').map((w) => w.trim()).filter(Boolean);
export const paises = [...partir(PAISES), ...partir(OTRAS)].map(([es, en, gente, capital, continente, bandera], i) => ({ es: lista(es), en: lista(en), gente: lista(gente), capital: lista(capital), continente, bandera, region: i >= partir(PAISES).length }));
export const banderas = partir(DE_USO).map(([es, en, bandera]) => ({ es: lista(es), en: lista(en), bandera }));
