// Indian food, plus the gym basics. Typical home or restaurant values per serving, so treat them as good estimates.
// name | serving | protein g | carbs g | fat g | fibre g | other names people search for
const DATA = {
'Dosa, idli and breakfast': `Idli|2 pieces, 80 g|4|24|.5|1.5|idly
Rava idli|2 pieces, 120 g|6|30|7|2|sooji
Ragi idli|2 pieces, 90 g|4|26|1|3|finger millet
Thatte idli|1 large, 110 g|5|33|1|2|plate idli bidadi
Podi idli|2 pieces with podi and ghee|6|27|9|2.5|gunpowder
Button idli|10 small, 100 g|5|30|1|2|mini sambar
Sambar idli|2 pieces in sambar|8|36|4|5|
Kanchipuram idli|1 piece, 90 g|4|23|5|2|kancheepuram
Plain dosa|1 medium, 90 g|4|30|5|1.5|sada saada
Masala dosa|1 with potato, 180 g|7|52|13|4|dose
Mysore masala dosa|1, 200 g|8|55|17|5|red chutney
Benne dosa|1, 130 g|5|38|18|2|butter davangere
Ghee roast dosa|1 large, 120 g|5|40|15|2|paper
Set dosa|3 pieces, 150 g|7|48|6|2.5|sponge
Rava dosa|1, 110 g|4|34|10|2|sooji onion
Onion dosa|1, 130 g|5|36|8|2.5|uttapam eerulli
Neer dosa|3 pieces, 120 g|3|34|3|1|neeru rice mangalore
Ragi dosa|1, 90 g|4|28|5|4|finger millet
Pesarattu|1, 120 g|10|30|5|6|moong green gram dosa
Adai|1, 100 g|9|32|6|5|lentil dosa
Egg dosa|1 with one egg|10|31|11|1.5|mutta anda
Cheese dosa|1, 130 g|10|32|15|1.5|
Paneer dosa|1, 170 g|14|36|18|2.5|
Oats dosa|1, 90 g|5|26|5|3.5|
Uttapam|1, 150 g|6|40|7|3|uthappam oothappam
Appam|1, 70 g|2|23|2|1|aapam palappam hopper
Egg appam|1, 120 g|9|23|7|1|mutta hopper
Idiyappam|3 pieces, 120 g|3|38|.5|1.5|string hopper noolputtu shavige
Puttu|1 cylinder, 150 g|5|50|6|4|steamed rice cake coconut
Puttu and kadala|1 plate|14|72|14|13|kerala
Paniyaram|6 pieces, 120 g|5|32|8|2|paddu gunta ponganalu appe
Medu vada|2 pieces, 100 g|8|26|15|5|uddina vade ulundu wada
Masala vada|2 pieces, 90 g|8|24|13|6|parippu dal ambode wada
Maddur vada|1 piece, 60 g|3|24|11|1.5|
Curd vada|2 pieces with curd|11|32|16|5|dahi vada thayir mosaru bhalla
Upma|1 cup, 200 g|6|38|9|3|uppittu rava uppuma
Khara bath|1 cup, 200 g|6|40|11|3.5|
Kesari bath|half cup, 100 g|2|36|10|.5|sheera
Vermicelli upma|1 cup, 180 g|6|38|7|2.5|semiya shavige
Ven pongal|1 cup, 220 g|9|42|13|3.5|khara huggi
Sweet pongal|half cup, 120 g|3|40|9|1.5|sakkarai chakkara sihi
Poha|1 cup, 180 g|5|42|8|3|avalakki aval flattened rice kanda batata
Bisi bele bath|1 cup, 250 g|10|48|11|6|bisibele huli anna
Akki roti|1, 100 g|3|36|7|2|rice rotti
Ragi rotti|1, 100 g|4|34|6|5|finger millet
Puri|3 pieces, 75 g|5|32|17|3|poori
Puri and potato sabzi|3 puris with sabzi|8|52|24|6|poori bhaji saagu
Chole bhature|2 bhature with chole|20|92|38|14|chana bhatura
Aloo paratha|1, 130 g|5|38|12|4|alu stuffed
Gobi paratha|1, 130 g|5|34|11|4|cauliflower
Paneer paratha|1, 140 g|12|34|16|3.5|
Methi thepla|2 pieces, 80 g|5|30|9|4|gujarati
Moong dal chilla|2 pieces, 140 g|14|28|7|6|cheela pudla
Besan chilla|2 pieces, 130 g|11|27|9|5|cheela gram flour
Dalia upma|1 cup, 200 g|6|36|6|7|broken wheat lapsi
Sabudana khichdi|1 cup, 180 g|4|56|14|2|sago
Bread omelette|2 slices, 2 eggs|18|28|17|2.5|toast egg
Bread butter jam|2 slices|5|40|10|2.5|toast
Oats porridge with milk|1 bowl, 250 g|11|38|8|5|
Masala oats|1 bowl, 200 g|6|29|5|4|
Muesli with milk|50 g and 200 ml milk|11|46|9|5|granola cereal
Cornflakes with milk|30 g and 200 ml milk|8|37|7|1|cereal
Ragi malt|1 glass, 250 ml|6|32|4|3|java ambli porridge`,
'Roti and breads': `Roti|1 medium, 40 g|3|18|1|3|chapati phulka chapathi
Roti with ghee|1 medium|3|18|5|3|chapati phulka
Tandoori roti|1, 60 g|5|29|1|4|
Butter naan|1, 90 g|7|45|9|2|nan
Plain naan|1, 85 g|7|44|5|2|nan
Garlic naan|1, 95 g|7|46|9|2|nan
Kulcha|1, 90 g|7|45|7|2|amritsari
Rumali roti|1, 60 g|5|32|2|1.5|
Lachha paratha|1, 80 g|5|34|13|3|layered
Plain paratha|1, 70 g|4|29|9|3.5|parota
Kerala parotta|1, 80 g|5|36|13|1.5|porotta malabar paratha barotta
Kothu parotta|1 plate, 300 g|20|68|28|5|kottu egg chicken
Jowar roti|1, 60 g|4|28|1|4|jolada rotti bhakri sorghum
Bajra roti|1, 60 g|5|28|2.5|5|bhakri rotla pearl millet
Makki ki roti|1, 80 g|4|36|5|4|corn maize
Missi roti|1, 60 g|6|24|4|4|besan
Ragi mudde|1 ball, 200 g|6|58|1|9|ragi ball sangati kali
Bhatura|1, 90 g|6|42|14|2|
Pathiri|2 pieces, 80 g|3|33|1|1|rice malabar
Pav|2 pieces, 80 g|7|42|4|2|bun bread
White bread|2 slices, 56 g|5|28|2|1.5|toast
Brown bread|2 slices, 60 g|6|26|2|4|wheat toast`,
'Rice and biryani': `White rice, cooked|1 cup, 160 g|4|45|.5|.5|chawal anna chor sona masoori basmati
Brown rice, cooked|1 cup, 180 g|5|46|2|3.5|
Matta rice, cooked|1 cup, 170 g|4|44|.5|2|kerala red rosematta
Chicken biryani|1 plate, 350 g|32|72|22|4|hyderabadi dum murgh biriyani
Mutton biryani|1 plate, 350 g|30|70|28|4|gosht lamb biriyani
Beef biryani|1 plate, 350 g|33|70|25|4|biriyani
Egg biryani|1 plate, 320 g|18|70|18|4|anda mutta biriyani
Prawn biryani|1 plate, 340 g|26|70|18|4|shrimp chemmeen biriyani
Fish biryani|1 plate, 340 g|28|70|19|4|meen biriyani
Veg biryani|1 plate, 320 g|10|72|15|7|vegetable biriyani
Paneer biryani|1 plate, 330 g|20|70|26|5|biriyani
Donne biryani, chicken|1 plate, 350 g|32|68|24|4|military hotel bengaluru
Ghee rice with chicken curry|1 plate|32|70|30|3|neychoru
Veg pulao|1 cup, 200 g|5|42|8|3.5|pilaf palav
Chicken pulao|1 cup, 220 g|18|40|12|2|palav
Ghee rice|1 cup, 180 g|4|45|11|1|neychoru
Jeera rice|1 cup, 170 g|4|44|7|1|cumin
Lemon rice|1 cup, 180 g|5|45|10|2.5|chitranna nimbu
Tamarind rice|1 cup, 180 g|5|48|11|3|puliyogare pulihora puliyodarai
Coconut rice|1 cup, 180 g|5|44|14|3.5|thengai
Tomato rice|1 cup, 190 g|5|45|9|2.5|thakkali
Curd rice|1 cup, 220 g|7|38|8|1|thayir sadam mosaranna dahi chawal
Vangi bath|1 cup, 200 g|5|43|10|4|brinjal rice
Sambar rice|1 cup, 250 g|9|46|7|5|sadam
Rasam rice|1 cup, 240 g|5|44|3|2|saaru anna
Rajma chawal|1 plate, 350 g|16|76|8|13|kidney beans rice
Dal chawal|1 plate, 350 g|14|72|7|8|rice dal
Moong dal khichdi|1 cup, 220 g|9|38|6|5|kichdi
Egg fried rice|1 plate, 300 g|14|62|15|3|anda chinese
Chicken fried rice|1 plate, 320 g|24|62|16|3|chinese
Veg fried rice|1 plate, 300 g|8|64|13|4|chinese
Schezwan chicken rice|1 plate, 320 g|24|64|18|3|szechuan
Kerala meals, veg|1 plate|18|110|20|14|sadya thali oota banana leaf
North Indian veg thali|1 plate|24|105|32|16|meals
South Indian veg meals|1 plate|17|108|18|13|thali oota`,
'Dal, sambar and beans': `Dal tadka|1 cup, 200 g|11|26|7|8|daal toor arhar yellow lentil fry
Dal fry|1 cup, 200 g|11|26|9|8|daal lentil
Plain dal|1 cup, 200 g|10|25|2|8|daal toor boiled pappu
Moong dal|1 cup, 200 g|12|26|4|8|daal green gram mung
Masoor dal|1 cup, 200 g|12|26|4|8|daal red lentil
Chana dal|1 cup, 200 g|12|30|6|10|daal bengal gram
Urad dal|1 cup, 200 g|13|27|5|9|daal black gram
Dal makhani|1 cup, 200 g|12|27|15|9|daal butter black
Panchmel dal|1 cup, 200 g|12|27|6|9|daal mixed
Dal palak|1 cup, 200 g|11|23|6|8|daal spinach
Sambar|1 cup, 200 g|6|18|4|5|sambhar huli saaru
Rasam|1 cup, 200 ml|2|8|2|1.5|saaru chaaru pepper soup
Bassaru|1 cup, 200 g|7|20|4|6|karnataka
Rajma|1 cup, 200 g|12|32|6|11|kidney bean masala curry
Chole|1 cup, 200 g|13|36|10|11|chana masala chickpea channa
Kala chana curry|1 cup, 200 g|13|34|7|12|kadala black chickpea
Lobia curry|1 cup, 200 g|11|30|6|9|black eyed peas alasande vanpayar
Green gram curry|1 cup, 200 g|12|28|6|10|cherupayar moong hesaru kalu
Horse gram curry|1 cup, 200 g|12|28|5|8|hurali kulthi muthira kollu
Parippu curry|1 cup, 200 g|10|24|10|7|kerala moong coconut dal
Kadhi pakora|1 cup, 220 g|8|22|13|3|curd curry
Majjige huli|1 cup, 200 g|5|12|9|3|mor kuzhambu moru curry
Moru curry|1 cup, 200 g|5|9|7|1|pulissery kerala
Sprouts|1 cup, 100 g|8|17|1|6|moong salad molake
Sundal|1 cup, 120 g|10|28|6|9|chickpea usli
Soya chunks curry|1 cup, 200 g|24|20|8|8|nutrela meal maker
Soya chunks, dry|50 g|26|16|.5|6.5|nutrela meal maker`,
'Vegetable curries': `Aloo gobi|1 cup, 180 g|4|22|9|5|potato cauliflower
Aloo matar|1 cup, 200 g|5|26|8|5|potato peas
Jeera aloo|1 cup, 150 g|3|27|8|4|potato
Dum aloo|1 cup, 200 g|5|28|15|4|potato kashmiri
Potato roast|1 cup, 150 g|3|28|10|4|aloo fry urulai
Baingan bharta|1 cup, 180 g|3|14|9|6|brinjal eggplant
Ennegayi|2 brinjals, 180 g|6|16|18|7|stuffed eggplant badanekai gutti vankaya
Bhindi masala|1 cup, 150 g|3|13|10|5|okra ladies finger fry bendekai vendakkai
Palak paneer|1 cup, 200 g|14|10|20|4|spinach saag
Sarson ka saag|1 cup, 200 g|6|14|10|7|mustard greens
Mixed veg curry|1 cup, 200 g|5|20|10|6|vegetable kurma sabzi
Veg korma|1 cup, 200 g|6|20|16|6|kurma saagu
Veg kolhapuri|1 cup, 200 g|6|20|14|6|
Malai kofta|2 koftas in gravy, 220 g|11|24|27|4|
Mushroom masala|1 cup, 180 g|6|11|10|3|anabe
Cabbage poriyal|1 cup, 120 g|2|10|6|4|thoran palya cabbage
Beans poriyal|1 cup, 120 g|3|11|6|5|thoran palya
Carrot beans palya|1 cup, 120 g|2|12|6|5|poriyal thoran
Beetroot palya|1 cup, 120 g|2|14|6|4|poriyal thoran
Avial|1 cup, 200 g|5|20|14|7|aviyal kerala
Olan|1 cup, 200 g|4|14|11|4|kerala ash gourd
Kootu|1 cup, 200 g|7|20|7|6|lentil vegetable
Erissery|1 cup, 200 g|7|28|10|7|pumpkin beans kerala
Vegetable stew|1 cup, 220 g|4|18|14|4|ishtu kerala coconut
Lauki sabzi|1 cup, 200 g|2|10|6|3|bottle gourd dudhi sorekai
Karela fry|1 cup, 100 g|2|9|9|4|bitter gourd pavakka hagalakai
Tinda masala|1 cup, 180 g|3|12|7|4|
Methi malai matar|1 cup, 200 g|8|18|20|6|fenugreek peas
Gobi manchurian|1 plate, 200 g|6|34|18|5|cauliflower chinese
Undhiyu|1 cup, 200 g|7|28|20|9|gujarati
Capsicum masala|1 cup, 180 g|4|14|11|5|bell pepper
Kathal curry|1 cup, 200 g|5|28|10|5|jackfruit chakka idichakka
Kappa|1 cup, 200 g|3|60|7|4|tapioca cassava kerala boiled
Green salad|1 bowl, 150 g|2|9|.5|3|cucumber tomato onion kachumber`,
'Paneer and tofu': `Paneer, raw|100 g|18|4|22|0|cottage cheese
Paneer, low fat|100 g|22|5|10|0|
Paneer butter masala|1 cup, 200 g|14|14|28|2.5|makhani
Kadai paneer|1 cup, 200 g|15|12|23|3|karahi
Shahi paneer|1 cup, 200 g|14|14|27|2|
Matar paneer|1 cup, 200 g|14|17|17|4.5|mutter peas
Paneer tikka|6 pieces, 150 g|20|8|20|1.5|
Paneer bhurji|1 cup, 150 g|20|9|24|2|scrambled
Chilli paneer|1 plate, 200 g|18|20|24|2.5|
Paneer 65|1 plate, 180 g|18|20|26|2|
Paneer tikka masala|1 cup, 220 g|17|14|25|3|
Tofu, firm|100 g|13|3|8|1.5|soya paneer
Tofu bhurji|1 cup, 150 g|16|7|13|3|`,
'Eggs': `Boiled egg|1 large|6|.5|5|0|muttai anda motte
Egg white|1 large|3.5|.2|0|0|
Boiled egg whites|4 whites|14|1|0|0|
Omelette, 2 eggs|1|13|2|14|.5|anda masala
Omelette, 3 egg whites|1|11|2|4|.5|
Fried egg|1 large|6|.5|7|0|bullseye half
Egg bhurji|2 eggs|14|5|16|1|scrambled podimas anda
Egg curry|2 eggs in gravy|15|10|20|2|anda mutta motte masala
Egg roast, Kerala|2 eggs|14|12|18|2.5|mutta
Egg roll|1|15|38|20|2|kathi frankie
Egg puff|1, 100 g|8|26|18|1.5|patty bakery`,
'Chicken': `Chicken curry|1 cup, 200 g|26|8|14|1.5|murgh masala kozhi koli saaru kolambu
Chicken curry, Kerala|1 cup, 200 g|25|9|19|2|nadan kozhi coconut varutharacha
Chicken curry, boneless|1 cup, 200 g|32|8|13|1.5|murgh
Butter chicken|1 cup, 220 g|28|12|28|2|murgh makhani
Chicken tikka masala|1 cup, 220 g|30|12|20|2|
Kadai chicken|1 cup, 200 g|28|9|16|2|karahi
Chicken korma|1 cup, 200 g|26|10|21|2|kurma
Chicken chettinad|1 cup, 200 g|27|9|17|2.5|
Andhra chicken curry|1 cup, 200 g|27|8|17|2|kodi kura
Chicken vindaloo|1 cup, 200 g|27|9|15|2|goan
Chicken saagwala|1 cup, 200 g|28|8|15|3|palak spinach
Chicken stew|1 cup, 220 g|24|12|17|2|ishtu kerala
Pepper chicken|1 plate, 180 g|33|7|15|1.5|dry
Chicken sukka|1 plate, 180 g|32|8|18|3|kori mangalore dry chukka
Chicken ghee roast|1 plate, 180 g|32|7|25|1.5|kundapura mangalore
Chicken roast, Kerala|1 plate, 180 g|31|9|18|2|nadan
Chicken 65|1 plate, 180 g|32|16|20|1|
Chilli chicken|1 plate, 200 g|30|18|18|1.5|chinese
Chicken manchurian|1 plate, 200 g|28|20|17|1.5|
Chicken lollipop|4 pieces, 180 g|26|14|22|.5|
Chicken kebab|6 pieces, 150 g|30|10|14|.5|kabab fry
Fried chicken|2 pieces, 200 g|36|18|28|1|broasted kfc
Al faham|quarter, 200 g|40|4|17|.5|alfaham grilled arabic
Shawarma roll, chicken|1, 250 g|27|42|22|3|shawerma
Kuzhimandhi, chicken|1 plate, 400 g|42|80|22|3|mandi arabic
Tandoori chicken|2 pieces, 200 g|40|5|13|.5|
Chicken tikka|6 pieces, 150 g|34|4|9|.5|
Malai tikka|6 pieces, 150 g|32|5|17|0|reshmi
Seekh kebab, chicken|2 pieces, 120 g|24|5|11|1|kabab
Grilled chicken|quarter, 180 g|38|3|14|.5|rotisserie
Chicken breast, cooked|100 g|31|0|3.5|0|boiled grilled
Chicken breast, raw|100 g|23|0|2|0|
Chicken thigh, cooked|100 g|25|0|11|0|leg
Chicken liver fry|1 cup, 120 g|26|6|12|1|
Chicken keema|1 cup, 180 g|32|7|15|1.5|mince kheema
Chicken soup|1 bowl, 250 ml|12|6|4|1|clear
Chicken roll|1|22|40|18|2.5|kathi frankie wrap
Chicken puff|1, 100 g|9|26|18|1.5|patty bakery
Chicken momos|6 pieces, 150 g|15|28|7|1.5|dumpling steamed`,
'Mutton and lamb': `Mutton curry|1 cup, 200 g|25|7|21|1.5|gosht goat lamb aatirachi masala
Mutton rogan josh|1 cup, 200 g|26|7|22|1.5|kashmiri lamb
Mutton korma|1 cup, 200 g|24|10|26|2|kurma
Mutton curry, Kerala|1 cup, 200 g|25|9|24|2|aattirachi coconut
Mutton stew|1 cup, 220 g|22|11|22|2|ishtu
Mutton pepper fry|1 plate, 150 g|30|6|21|1.5|dry varuval chukka sukka
Mutton keema|1 cup, 180 g|27|8|23|2|mince kheema
Keema pav|1 plate|30|48|26|4|kheema
Mutton saagwala|1 cup, 200 g|25|8|20|3|palak
Laal maas|1 cup, 200 g|26|6|24|1.5|rajasthani
Nihari|1 bowl, 250 g|28|10|24|1|
Haleem|1 bowl, 250 g|24|28|18|5|
Mutton seekh kebab|2 pieces, 120 g|20|4|19|1|kabab
Galouti kebab|3 pieces, 100 g|16|7|21|1|tunday kabab
Mutton chops|2 pieces, 150 g|27|4|24|.5|lamb
Paya soup|1 bowl, 250 ml|14|3|9|.5|trotters kaal
Mutton soup|1 bowl, 250 ml|13|5|8|.5|bone
Mutton liver fry|1 cup, 120 g|27|7|13|1|
Brain fry|1 plate, 120 g|13|4|20|.5|bheja
Mutton, cooked lean|100 g|27|0|9|0|goat`,
'Beef and pork': `Beef curry|1 cup, 200 g|28|8|18|2|erachi pothu irachi gravy
Beef curry, Kerala|1 cup, 200 g|28|10|22|2.5|nadan varutharacha coconut
Beef fry, Kerala|1 plate, 150 g|34|8|21|2.5|ularthiyathu roast coconut BDF
Beef roast|1 plate, 180 g|35|10|20|2|
Beef chilli|1 plate, 180 g|32|14|20|2|dry
Beef pepper fry|1 plate, 150 g|34|6|18|1.5|
Beef keema|1 cup, 180 g|30|7|21|1.5|mince
Beef cutlet|2 pieces, 120 g|16|18|15|2|
Beef sukka|1 plate, 150 g|33|7|20|2.5|chukka
Beef kebab|2 pieces, 120 g|24|5|17|1|seekh kabab
Beef steak|150 g cooked|40|0|18|0|sirloin
Beef liver fry|1 cup, 120 g|30|8|11|1|
Kappa biryani|1 plate, 350 g|28|62|22|6|ellum kappayum tapioca beef
Beef, cooked lean|100 g|29|0|9|0|
Pork vindaloo|1 cup, 200 g|25|8|26|1.5|goan
Pork fry|1 plate, 150 g|29|5|29|1|pandi roast
Pandi curry|1 cup, 200 g|27|6|28|1.5|coorg kodava pork
Pork sorpotel|1 cup, 200 g|25|6|25|1|goan mangalore
Pork ribs|4 ribs, 200 g|34|8|38|.5|bbq
Bacon|3 slices, 30 g|11|.5|13|0|
Pork sausage|2 pieces, 100 g|14|4|24|0|`,
'Fish': `Fish curry|1 cup, 200 g|24|7|11|1.5|meen machli macchi meenu saaru
Fish curry, Kerala red|1 cup, 200 g|24|7|10|2|meen mulakittathu kottayam kudampuli
Fish curry, coconut|1 cup, 200 g|24|9|17|2|meen mangalore gassi
Fish moilee|1 cup, 220 g|24|9|20|1.5|molee moily
Fish curry, Goan|1 cup, 200 g|23|9|15|2|xitt kodi
Fish curry, Bengali|1 cup, 200 g|24|8|13|1.5|macher jhol rohu
Fish curry, Andhra|1 cup, 200 g|24|9|13|2|chepala pulusu
Shorshe ilish|1 piece in gravy, 180 g|25|5|27|1.5|hilsa mustard bengali
Fish fry|1 piece, 120 g|24|6|12|1|meen varuthathu tawa
Rava fish fry|1 piece, 130 g|24|14|14|1|sooji
Seer fish fry|1 slice, 120 g|27|3|12|.5|neymeen surmai anjal vanjaram king
Pomfret fry|1 medium, 150 g|28|5|14|.5|avoli paplet manji
Mackerel fry|2 pieces, 150 g|29|3|23|.5|ayala bangda bangude
Sardine fry|4 pieces, 120 g|26|3|17|.5|mathi chaala tarle boothai
Karimeen pollichathu|1 fish, 200 g|30|9|18|2|pearl spot banana leaf
Fish tikka|6 pieces, 150 g|30|5|9|.5|
Amritsari fish|1 plate, 150 g|26|14|17|1|pakora
Fish fingers|5 pieces, 125 g|15|22|12|1|
Apollo fish|1 plate, 180 g|27|14|17|1|
Rohu, cooked|100 g|20|0|4|0|
Tuna, canned in water|1 tin, 120 g|28|0|1|0|choora
Salmon, cooked|100 g|22|0|13|0|
Dried fish fry|30 g|17|1|7|0|unakka meen karuvadu`,
'Prawns and seafood': `Prawn curry|1 cup, 200 g|23|7|11|1.5|prawns jhinga chemmeen shrimp eral sigadi royyala
Prawn curry, Kerala|1 cup, 200 g|22|9|17|2|chemmeen coconut mango raw
Prawn curry, Goan|1 cup, 200 g|22|9|16|2|prawns
Prawn moilee|1 cup, 220 g|22|9|19|1.5|molee
Prawn malai curry|1 cup, 200 g|21|9|21|1.5|chingri bengali
Prawn masala|1 cup, 180 g|25|8|12|2|prawns dry thokku
Prawn roast|1 plate, 150 g|27|8|13|2|chemmeen ularthiyathu
Prawn ghee roast|1 plate, 150 g|26|6|21|1.5|mangalore
Prawn fry|1 plate, 150 g|26|9|13|1|jhinga
Prawn koliwada|1 plate, 150 g|23|16|16|1|
Butter garlic prawns|1 plate, 150 g|26|5|18|.5|
Prawn pickle|2 tbsp, 30 g|5|2|7|.5|achar
Prawns, cooked|100 g|24|0|.5|0|shrimp boiled
Crab curry|1 cup, 220 g|20|8|13|1.5|njandu nandu kekda yedi
Crab roast|1 plate, 200 g|22|9|15|2|masala njandu
Squid roast|1 plate, 150 g|23|9|13|1.5|koonthal kanava calamari
Squid fry|1 plate, 150 g|22|15|14|1|calamari koonthal
Mussels fry|1 plate, 120 g|20|11|14|1|kallumakkaya marvai
Mussels curry|1 cup, 200 g|18|9|14|1.5|kallumakkaya
Clams sukka|1 cup, 150 g|17|10|13|3|kakka erachi marwai`,
'Snacks and chaat': `Samosa|1 large, 100 g|4|30|16|3|singara aloo
Kachori|1, 60 g|4|23|14|2|pyaaz dal
Onion pakoda|1 plate, 100 g|7|30|20|4|bhajji pakora bonda
Mirchi bajji|2 pieces, 100 g|5|24|15|4|chilli bhajji
Aloo bonda|2 pieces, 120 g|5|32|14|3.5|batata vada
Banana fritters|2 pieces, 120 g|2|42|12|2.5|pazham pori ethakka appam
Vada pav|1|8|42|15|4|wada
Pav bhaji|2 pav with bhaji|13|66|20|9|
Pani puri|6 pieces|4|32|9|3|golgappa puchka gol gappe
Masala puri|1 plate|10|44|16|8|
Bhel puri|1 plate, 150 g|6|42|9|5|churumuri jhalmuri
Churumuri|1 plate, 100 g|4|32|9|3|puffed rice mandakki
Sev puri|6 pieces|5|32|15|4|
Dahi puri|6 pieces|8|38|14|4|
Papdi chaat|1 plate, 200 g|9|42|19|5|
Samosa chaat|1 plate, 250 g|11|48|22|8|chole
Aloo tikki|2 pieces, 120 g|4|32|11|4|
Dabeli|1|6|38|13|4|kutchi
Dhokla|4 pieces, 120 g|8|28|7|3|khaman
Khandvi|6 pieces, 100 g|6|15|9|2|
Misal pav|1 plate|18|62|24|12|usal
Cutlet, veg|2 pieces, 120 g|4|28|12|4|
Veg puff|1, 100 g|5|32|18|2.5|patty bakery
Spring roll, veg|2 pieces, 120 g|4|28|13|3|
Veg momos|6 pieces, 140 g|6|32|5|2.5|dumpling
Maggi|1 pack|8|44|13|3|instant noodles
Hakka noodles, veg|1 plate, 300 g|10|62|15|5|chowmein chow
Chicken noodles|1 plate, 320 g|25|62|18|4|chowmein hakka
Bhutta|1 cob, 150 g|5|30|2|4|corn roasted butta
Roasted chana|30 g|6|17|2|5|chickpea bhuna
Makhana, roasted|1 bowl, 30 g|3|21|3|2|fox nuts
Mixture|1 bowl, 30 g|4|14|11|2|namkeen farsan
Banana chips|1 bowl, 30 g|1|17|10|2|upperi nendran kerala
Murukku|3 pieces, 40 g|3|22|10|1.5|chakli chakkuli
Khakhra|2 pieces, 40 g|4|25|5|4|
Marie biscuits|4 pieces|2|20|3|.5|cookies
Glucose biscuits|6 pieces|3|28|5|.5|parle g
Burger, veg|1|12|46|17|4|
Burger, chicken|1|24|42|21|3|
Pizza, veg|2 slices, 200 g|20|56|20|4|
French fries|medium, 115 g|4|42|17|4|chips
Veg sandwich|1, grilled|10|40|13|4|cheese bombay toast`,
'Chutney, curd and sides': `Coconut chutney|3 tbsp, 45 g|1.5|4|10|2.5|thengai kayi nariyal
Tomato chutney|3 tbsp, 45 g|1|5|4|1|thakkali onion
Mint chutney|2 tbsp, 30 g|1|3|.5|1|pudina coriander green
Peanut chutney|3 tbsp, 45 g|4|6|9|2|shenga groundnut
Chutney podi|1 tbsp with oil|2|4|6|1.5|gunpowder milagai
Curd|1 cup, 200 g|7|9|8|0|dahi yogurt mosaru thayir
Curd, low fat|1 cup, 200 g|8|11|3|0|dahi yogurt
Greek yogurt|1 cup, 150 g|15|6|4|0|hung curd
Raita|1 cup, 150 g|5|9|5|1|boondi onion cucumber
Pickle|1 tbsp, 15 g|0|1.5|4|.5|achar uppinakayi mango lime
Papad, fried|2 pieces|4|11|7|1.5|appalam pappadam happala
Papad, roasted|2 pieces|4|11|1|1.5|appalam
Pachadi|half cup, 100 g|3|9|7|1.5|pineapple kerala kichadi
Inji curry|1 tbsp, 20 g|0|7|2|.5|ginger puli
Ghee|1 tsp, 5 g|0|0|5|0|tuppa neyyu
Butter|1 tbsp, 14 g|0|0|11.5|0|makhan benne
Cooking oil|1 tbsp, 14 g|0|0|14|0|
Coconut, grated|2 tbsp, 20 g|.7|3|7|2|thengai
Sugar|1 tsp, 4 g|0|4|0|0|
Jaggery|1 piece, 10 g|0|10|0|0|gur bella
Honey|1 tbsp, 20 g|0|16|0|0|
Cheese slice|1, 20 g|4|1|5|0|cube`,
'Sweets': `Gulab jamun|2 pieces, 100 g|5|50|14|.5|jamoon
Rasgulla|2 pieces, 100 g|5|42|2|0|rosogolla
Rasmalai|2 pieces, 150 g|10|38|15|.5|
Jalebi|2 pieces, 70 g|2|46|10|.5|jilebi
Mysore pak|1 piece, 40 g|2|20|14|.5|
Besan laddu|1, 40 g|4|20|11|2|ladoo gram
Boondi laddu|1, 50 g|3|30|10|1|ladoo tirupati motichoor
Rava laddu|1, 40 g|3|24|8|.5|ladoo sooji
Coconut laddu|1, 35 g|2|18|9|2|ladoo nariyal
Kaju katli|2 pieces, 30 g|3|16|7|.5|barfi cashew
Milk barfi|1 piece, 40 g|4|21|8|0|burfi
Milk peda|2 pieces, 40 g|4|24|7|0|dharwad
Rice kheer|1 cup, 180 g|6|40|9|.5|payasam
Semiya payasam|1 cup, 180 g|6|42|10|1|vermicelli kheer
Ada pradhaman|1 cup, 180 g|4|50|16|1.5|kerala payasam
Parippu payasam|1 cup, 180 g|6|48|14|4|kerala moong
Gajar halwa|half cup, 100 g|4|30|13|2.5|carrot
Sooji halwa|half cup, 100 g|3|38|13|1|sheera kesari
Moong dal halwa|half cup, 100 g|6|38|20|3|
Holige|1, 80 g|5|42|9|3|obbattu puran poli bobbatlu
Chiroti|1, 60 g|3|32|13|1|
Unniyappam|3 pieces, 75 g|3|38|10|2|kerala
Shrikhand|half cup, 100 g|6|34|9|0|
Kulfi|1 stick, 70 g|4|18|10|0|
Ice cream|1 scoop, 65 g|2|16|7|.5|
Dark chocolate|3 squares, 30 g|2|14|12|3|`,
'Fruit': `Banana|1 medium, 118 g|1|27|.5|3|pazham kela bale
Nendran banana|1 large, 150 g|2|46|.5|3.5|ethapazham plantain kerala
Apple|1 medium, 180 g|.5|25|.5|4.5|seb
Mango|1 cup, 165 g|1.5|25|.5|2.5|aam maavina manga
Orange|1 medium, 130 g|1|15|0|3|kittale
Papaya|1 cup, 145 g|.5|16|.5|2.5|
Guava|1 medium, 100 g|2.5|14|1|5.5|perakka seebe amrood
Watermelon|2 cups, 300 g|2|23|.5|1|tarbooz
Pineapple|1 cup, 165 g|1|22|0|2.5|ananas
Pomegranate|1 cup, 170 g|3|32|2|7|anar dalimbe
Grapes|1 cup, 150 g|1|27|0|1.5|angoor
Chikoo|1, 100 g|.5|20|1|5|sapota
Jackfruit|1 cup, 150 g|2.5|35|1|2.5|chakka halasina kathal
Sweet lime|1, 150 g|1|14|.5|3|mosambi
Custard apple|1, 150 g|3|35|1|6|sitaphal
Dragon fruit|1, 200 g|2|26|.5|6|
Kiwi|1, 75 g|1|11|.5|2|
Avocado|half, 100 g|2|9|15|7|butter fruit
Sweet potato, boiled|1 medium, 150 g|2.5|30|0|5|shakarkandi genasu
Potato, boiled|1 medium, 150 g|3|30|0|3|aloo`,
'Nuts and seeds': `Almonds|10 pieces, 12 g|2.5|2.5|6|1.5|badam
Cashews|10 pieces, 15 g|3|4.5|7|.5|kaju
Walnuts|5 halves, 14 g|2|2|9|1|akhrot
Pistachios|20 pieces, 15 g|3|4|7|1.5|pista
Peanuts, roasted|30 g|8|5|15|2.5|groundnut moongphali shenga kadala
Peanuts, boiled|1 cup, 100 g|13|21|22|9|groundnut
Peanut butter|2 tbsp, 32 g|8|7|16|2|
Dates|3 pieces, 30 g|.5|22|0|2|khajur eethapazham
Raisins|2 tbsp, 20 g|.5|16|0|1|kismis
Pumpkin seeds|2 tbsp, 20 g|6|2|10|1|
Chia seeds|1 tbsp, 12 g|2|5|4|4|
Flax seeds|1 tbsp, 10 g|2|3|4|3|alsi
Peanut chikki|1 piece, 30 g|4|16|7|1.5|kadalai mittai
Mixed nuts trail|30 g|5|9|14|2.5|dry fruits`,
'Drinks': `Tea with milk and sugar|1 cup, 150 ml|2|11|2.5|0|chai chaya
Tea, no sugar|1 cup, 150 ml|2|3|2.5|0|chai
Filter coffee|1 cup, 150 ml|3|12|3|0|kaapi kapi
Black coffee|1 cup|.3|0|0|0|
Milk, full cream|1 glass, 250 ml|8|12|15|0|doodh paal haalu
Milk, toned|1 glass, 250 ml|8|12|8|0|doodh
Milk, skimmed|1 glass, 250 ml|9|13|.5|0|
Turmeric milk|1 glass, 250 ml|8|16|8|.5|haldi
Badam milk|1 glass, 250 ml|9|28|10|1|almond
Buttermilk|1 glass, 250 ml|3|5|2|0|majjige chaas sambharam moru
Sweet lassi|1 glass, 300 ml|9|38|9|0|
Mango lassi|1 glass, 300 ml|8|44|8|1|
Boost or Horlicks with milk|1 glass, 250 ml|10|28|8|1|bournvita
Tender coconut water|1, 300 ml|1|11|0|2|elaneer karikku nariyal
Lime juice, sweet|1 glass, 250 ml|0|22|0|0|nimbu pani lemonade
Sugarcane juice|1 glass, 250 ml|0|45|0|0|ganne
Fresh orange juice|1 glass, 250 ml|2|26|.5|.5|
Falooda|1 glass|9|62|13|2|
Banana milkshake|1 glass, 300 ml|9|45|8|3|sharjah
Cola|1 can, 330 ml|0|35|0|0|coke pepsi soft drink
Energy drink|1 can, 250 ml|0|28|0|0|red bull`,
'Gym food': `Whey shake|1 scoop in water|24|3|2|0|protein
Whey shake with milk|1 scoop, 250 ml|32|15|10|0|protein
Whey isolate|1 scoop in water|27|1|.5|0|protein
Plant protein shake|1 scoop in water|22|5|3|2|pea soya
Casein shake|1 scoop in water|24|4|1|0|
Mass gainer|1 serving, 100 g|20|72|3|2|
Protein bar|1, 60 g|20|22|8|5|
Sattu drink|1 glass, 40 g sattu|9|25|2.5|6|chana flour
Oats, dry|50 g|7|33|3.5|5|
Soya milk|1 glass, 250 ml|8|10|4|1.5|
Banana peanut butter toast|2 slices|13|58|19|8|
Quinoa, cooked|1 cup, 185 g|8|39|3.5|5|
Millet, cooked|1 cup, 170 g|6|41|2|2.5|foxtail navane siridhanya thinai`
};
const TAG = { 'Whey shake': 'Whey', 'Whey shake with milk': 'Whey', 'Whey isolate': 'Whey', 'Plant protein shake': 'Plant protein', 'Protein bar': 'Bar' };
export const FOODS = Object.entries(DATA).flatMap(([g, t]) => t.split('\n').map(l => {
  const [n, s, p, c, f, fi, a] = l.split('|'), x = { g, n, s, p: +p, c: +c, f: +f, fi: +fi }; const kc = x.p * 4 + x.c * 4 + x.f * 9; x.kc = kc < 30 ? Math.round(kc) : Math.round(kc / 5) * 5; if (TAG[n]) x.tag = TAG[n]; x.a = a || ''; return x;
}));
export const FOOD_GROUPS = Object.keys(DATA);

/* ---- search that forgives spelling: dosaa, idly, biriyani, currys and mutten all land ---- */
const plain = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]+/g, ' ').replace(/oo/g, 'u').replace(/ee/g, 'i').replace(/w/g, 'v').replace(/ph/g, 'f').replace(/([tdbgkcjs])h/g, '$1').replace(/z/g, 'j').replace(/iy/g, 'y').replace(/(.)\1+/g, '$1').replace(/y\b/g, 'i').trim();
const near = (a, b, max) => { if (Math.abs(a.length - b.length) > max) return false; let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const r = [i]; for (let j = 1; j <= b.length; j++) r[j] = Math.min(r[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = r; } return row[b.length] <= max; };
const words = s => plain(s.toLowerCase().replace(/([a-z]{2,}[^s\W])s\b/g, '$1')).split(' ').filter(Boolean);
const TOP = new Set(['White rice, cooked', 'Roti', 'Idli', 'Plain dosa', 'Masala dosa', 'Dal tadka', 'Sambar', 'Chicken curry', 'Fish curry', 'Prawn curry', 'Beef curry', 'Mutton curry', 'Egg curry', 'Boiled egg', 'Curd', 'Banana', 'Medu vada', 'Paneer butter masala']);
const INDEX = new Map(); const idx = x => { let v = INDEX.get(x.n + x.a); if (!v) INDEX.set(x.n + x.a, v = { n: words(x.n), a: words(x.a || ''), g: words(x.g || ''), j: words(x.n + ' ' + (x.a || '')).join(''), top: TOP.has(x.n) ? 4 : 0 }); return v; };
/** how well a food matches, 0 for not at all */
export function match(x, q) {
  const Q = words(q).filter(w => !['and', 'the', 'of', 'with'].includes(w)); if (!Q.length) return 1; const { n, a, top } = idx(x); let s = 0;
  for (const w of Q) {
    const hit = (L, k) => L.some(t => t === w) ? k : L.some(t => t.startsWith(w)) ? k * .85 : w.length > 2 && L.some(t => t.includes(w)) ? k * .55 : w.length > 3 && L.some(t => near(w, t, w.length > 6 ? 2 : 1)) ? k * .4 : 0;
    const v = Math.max(hit(n, 10), hit(a, 9)); if (!v) return 0; s += v;
  }
  return s + (n[0] === Q[0] ? 3 : n[0]?.startsWith(Q[0]) ? 1 : 0) - n.length * .3 + top;
}
export function search(L, q) {
  const hit = L.map(x => [x, match(x, q)]).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([x]) => x); if (hit.length) return hit;
  const w = words(q), one = w.join(''); return one.length < 3 ? [] : L.filter(x => idx(x).j.includes(one) || w.every(t => idx(x).g.some(g => g.startsWith(t))));
}
/** one entry for the log: `q` servings */
export const portion = (x, q) => { const r = v => Math.round(v * q * 10) / 10; return { n: q === 1 ? x.n : `${x.n} × ${q}`, p: r(x.p), c: r(x.c), f: r(x.f), fi: r(x.fi), kc: Math.round(x.kc * q), ...(x.tag ? { tag: x.tag } : null) }; };
