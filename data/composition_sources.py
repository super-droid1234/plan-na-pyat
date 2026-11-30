"""Состав продуктов для набора мамы: какие записи баз берём.

ФИЦ питания и биотехнологии, «Химический состав пищевых продуктов, используемых в РФ» (web.ion.ru/food/FD_tree_grid.aspx):
энергия, белок, кальций, железо, витамин C на 100 г съедобной части.
Фолатов и йода в открытой базе ФИЦ нет. Фолаты: USDA FoodData Central, SR Legacy (2018-04, CC0), «Folate, total», мкг/100 г
(берём продукты без обогащения). Йод в продуктах не считаем: открытых данных по российским продуктам нет; йод даёт йодированная соль.
"""

# id -> (узел дерева ФИЦ, название в ФИЦ, описание в USDA SR Legacy)
COMPOSITION = {
    "eggs": (r"s190\191\192", "Яйцо целое", "Egg, whole, raw, fresh"),
    "kefir": (r"s1\35\42\46", "Кефир 2,5 % жирности", "Milk, buttermilk, fluid, cultured, lowfat"),  # кефира без бренда в SR Legacy нет
    "milk": (r"s1\35\36\38", "Молоко пастеризованное, 2,5 % жирности",
             "Milk, reduced fat, fluid, 2% milkfat, with added vitamin A and vitamin D"),
    "curd": (r"s1\65\89\94", 'Творог "Крестьянский" 5,0 % жирности', "Cheese, cottage, lowfat, 2% milkfat"),
    "cheese": (r"s1\155\181\184", "Сыр Российский", "Cheese, gouda"),
    "fish_fillet": (r"s420\421\454\455", "Минтай", "Fish, pollock, Atlantic, raw"),
    "fish_canned": (r"s420\421\481\486", "Горбуша натуральная. Консервы",
                    "Fish, salmon, pink, canned, without salt, solids with bone and liquid"),
    "chicken": (r"s209\210\225\232", "Куры 1 кат.", "Chicken, broilers or fryers, meat and skin, raw"),
    "beef": (r"s209\210\213", "Говядина 1 кат.",
             "Beef, composite of trimmed retail cuts, separable lean and fat, trimmed to 1/8\" fat, all grades, raw"),
    "liver_beef": (r"s209\236\237\239", "Печень (говяжьи субпродукты)", "Beef, variety meats and by-products, liver, raw"),
    "beans": (r"s799\800\811", "Фасоль, зерно", "Beans, kidney, all types, mature seeds, raw"),
    "buckwheat": (r"s644\770\774", "Крупа гречневая ядрица", "Buckwheat groats, roasted, dry"),
    "oat_flakes": (r"s644\749\754", "Хлопья «Геркулес»", "Cereals, oats, regular and quick, not fortified, dry"),
    "cabbage": (r"s831\832\847\848", "Белокочанная", "Cabbage, raw"),
    "carrot": (r"s831\832\910\911", "Морковь", "Carrots, raw"),
    "greens": (r"s831\832\833\834", "Петрушка", "Parsley, fresh"),
    "veg_frozen": (r"s831\832\847\869", "Цветная (капуста)", "Cauliflower, frozen, unprepared"),
    "apple": (r"s1001\1002\1018\1024", "Яблоки", "Apples, raw, with skin (Includes foods for USDA's Food Distribution Program)"),
    "orange": (r"s1001\1002\1035\1036", "Апельсин", "Oranges, raw, all commercial varieties"),
    "banana": (r"s1001\1002\1043\1045", "Банан", "Bananas, raw"),
    "berries_frozen": (r"s1001\1046\1047\1058", "Смородина черная", "Currants, red and white, raw"),
}

ION_FIELDS = {
    "kcal": "Энерг ценн, в ккал.",
    "protein": "Белок, в %",
    "calcium": "Кальций, в мг%",
    "iron": "Железо, в мг%",
    "vitC": "Аскорб кисл, в мг%",
}
# Folate, total; если нет — Folate, food; если нет — Folate, DFE (у необогащённых продуктов они равны), мкг
USDA_FOLATE = ("1177", "1187", "1190")
