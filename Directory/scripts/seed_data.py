# Seed data for TYPE FOUNDRY DIRECTORY.
# Only facts the author is confident about are filled in. Entries with
# review=True carry just a name and the URL from the original list, and are
# flagged "To review" in the Admin dashboard so the editor can complete them.

STYLES = [
    ("Sans-serif", "sans-serif"), ("Serif", "serif"), ("Display", "display"),
    ("Monospace", "monospace"), ("Experimental", "experimental"), ("Grotesk", "grotesk"),
]
CATEGORIES = [
    ("Independent", "independent"), ("Collective", "collective"), ("Open source", "open-source"),
    ("Major foundry", "major-foundry"), ("Distributor", "distributor"), ("Resource", "resource"),
    ("Design studio", "design-studio"), ("Designer", "designer"), ("Multi-script", "multi-script"),
    ("Custom type", "custom-type"), ("School", "school"),
]

# (name, url, city, country, short, description, typefaces, styles, categories, tags, review)
F = []
def add(name, url, city=None, country=None, short=None, desc=None, typefaces=(),
        styles=(), cats=(), tags=(), review=False):
    F.append(dict(name=name, url=url, city=city, country=country, short=short, desc=desc,
                  typefaces=list(typefaces), styles=list(styles), cats=list(cats),
                  tags=list(tags), review=review))

# ---- Profiles written with confidence --------------------------------------
add("Klim Type Foundry", "https://klim.co.nz/", "Wellington", "New Zealand",
    "Kris Sowersby's foundry, known for meticulously researched retail and custom typefaces.",
    "Klim Type Foundry is the studio of type designer Kris Sowersby. Its catalogue spans text and display families built from close historical research, alongside custom work for brands and publications. Its specimens and essays are a reference point for contemporary type design.",
    ["Söhne", "Tiempos", "Founders Grotesk", "Calibre", "National"],
    ["sans-serif", "serif", "grotesk"], ["independent", "custom-type"])
add("Commercial Type", "https://commercialtype.com/", "New York / London", "United States",
    "Paul Barnes and Christian Schwartz's foundry, rooted in editorial type.",
    "Commercial Type was founded by Paul Barnes and Christian Schwartz, with offices in New York and London. Many of its families began as custom commissions for newspapers and magazines before being released for retail use.",
    ["Graphik", "Publico", "Lyon", "Canela", "Druk"],
    ["sans-serif", "serif", "display"], ["independent", "custom-type"], ["editorial"])
add("Lineto", "https://lineto.com", "Zurich", "Switzerland",
    "Swiss foundry behind some of the most widely used contemporary grotesques.",
    "Lineto is a Swiss type foundry started by Cornel Windlin and Stephan Müller. Its library collects typefaces by a close circle of designers and has shaped the look of contemporary Swiss-influenced graphic design.",
    ["Akkurat", "Circular", "Brown", "Replica", "Unica77"],
    ["sans-serif", "grotesk"], ["independent"], ["swiss"])
add("Dinamo", "https://abcdinamo.com/", "Berlin", "Germany",
    "Typeface design agency (ABC Dinamo) with retail fonts, custom work and type tools.",
    "Dinamo, founded by Johannes Breyer and Fabian Harb, publishes retail typefaces under the ABC prefix, develops custom fonts and builds experimental type tools. It works between Berlin and Basel.",
    ["ABC Favorit", "ABC Diatype", "ABC Monument Grotesk", "ABC Gravity"],
    ["sans-serif", "grotesk", "experimental"], ["independent", "custom-type"])
add("Optimo", "https://optimo.ch/typefaces", "Geneva", "Switzerland",
    "Geneva foundry with a catalogue of rigorous and idiosyncratic typefaces.",
    "Optimo is an independent type foundry based in Geneva. It publishes families by a group of designers, ranging from systematic grotesques to pixel-derived and display faces.",
    ["Theinhardt", "Maison", "Px Grotesk"],
    ["sans-serif", "grotesk"], ["independent"], ["swiss"])
add("Swiss Typefaces", "https://www.swisstypefaces.com/", "Vevey", "Switzerland",
    "Foundry by Ian Party and Maxime Büchi, known for SangBleu and Euclid.",
    "Swiss Typefaces is an independent foundry founded by Ian Party and Maxime Büchi. Its library mixes sharp contemporary serifs with geometric and grotesque sans families, plus custom commissions.",
    ["SangBleu", "Euclid", "Simplon"],
    ["sans-serif", "serif"], ["independent", "custom-type"], ["swiss"])
add("Grilli Type", "https://www.grillitype.com/", None, "Switzerland",
    "Swiss foundry known for its GT typeface families.",
    "Grilli Type is an independent Swiss type foundry. Its GT families combine Swiss typographic tradition with contemporary drawing, and are widely used in identities and editorial design.",
    ["GT America", "GT Walsheim", "GT Sectra", "GT Alpina"],
    ["sans-serif", "serif", "grotesk"], ["independent"], ["swiss"])
add("Pangram Pangram", "https://pangrampangram.com/", "Montreal", "Canada",
    "Montreal foundry with a large catalogue of PP typefaces and free trials.",
    "Pangram Pangram Foundry is based in Montreal. Its PP families range from neo-grotesques to high-contrast display serifs, and it offers free trial fonts for personal use.",
    ["PP Neue Montreal", "PP Editorial New", "PP Neue Machina"],
    ["sans-serif", "serif", "display"], ["independent"])
add("205TF", "https://www.205.tf", "Paris", "France",
    "French foundry collective publishing the work of independent designers.",
    "205TF is a Paris-based foundry that brings together typefaces by many French and international independent designers, presented through a shared catalogue and editorial specimens.",
    [], ["sans-serif", "serif", "display"], ["collective"])
add("Kyiv Type Foundry", "https://kyivtypefoundry.com/", "Kyiv", "Ukraine",
    "Independent foundry from Kyiv working across Latin and Cyrillic.",
    "Kyiv Type Foundry is an independent type foundry based in Kyiv, designing typefaces with Latin and Cyrillic support.",
    [], [], ["independent", "multi-script"])
add("Radim Peško", "https://radimpesko.com", "London", "United Kingdom",
    "Type designer Radim Peško's foundry (RP Digital Type Foundry).",
    "RP Digital Type Foundry publishes the typefaces of Radim Peško, a Czech-born designer whose faces are closely associated with art publishing and contemporary graphic design.",
    ["Fugue", "Agipo"], ["sans-serif", "display", "experimental"], ["independent", "designer"])
add("F37 Foundry", "https://f37foundry.com/", "Manchester", "United Kingdom",
    "Foundry from the Manchester studio Face37.",
    "F37 Foundry is the type foundry of Face37, a design studio in Manchester. It publishes retail families and creates custom typefaces for brands.",
    [], ["sans-serif", "display"], ["independent", "custom-type"])
add("BB-Bureau", "https://www.bb-bureau.fr", None, "France",
    "Benoît Bodhuin's foundry of playful, experimental typefaces.",
    "BB-Bureau publishes the typefaces of French designer Benoît Bodhuin, recognisable for their unconventional constructions and humour.",
    [], ["experimental", "display"], ["independent", "designer"])
add("Monotype", "https://www.monotype.com/", "Woburn, MA", "United States",
    "One of the largest type companies, owning Linotype, Hoefler&Co. and MyFonts.",
    "Monotype is a global type and technology company. Its library includes historic collections such as Monotype and Linotype, and it also runs custom type services and font licensing platforms.",
    ["Helvetica Now", "Gill Sans", "Times New Roman"],
    ["sans-serif", "serif"], ["major-foundry", "custom-type"])
add("Black[Foundry]", "https://black-foundry.com/", "Paris", "France",
    "Paris foundry specialised in multi-script and custom type.",
    "Black[Foundry] is a type design studio in Paris working on retail and custom typefaces, with particular expertise in multi-script and variable fonts.",
    [], [], ["independent", "custom-type", "multi-script"])
add("Zetafonts", "https://www.zetafonts.com/", "Florence", "Italy",
    "Italian foundry with a broad catalogue of retail and custom fonts.",
    "Zetafonts is a type foundry based in Florence, Italy, publishing a large retail catalogue and working on custom typefaces.",
    ["Cocogoose"], ["sans-serif", "display"], ["independent", "custom-type"], ["italy"])
add("Velvetyne", "https://velvetyne.fr/", None, "France",
    "Libre type foundry publishing free and open-source fonts.",
    "Velvetyne Type Foundry is a French libre foundry. All its typefaces are released under open licences, many of them experimental and display-oriented.",
    [], ["experimental", "display"], ["open-source", "collective"])
add("Displaay", "https://displaay.net/", "Prague", "Czech Republic",
    "Martin Vácha's Prague foundry for contemporary sans and display type.",
    "Displaay Type Foundry is an independent foundry from Prague founded by Martin Vácha, publishing contemporary sans-serif and display families.",
    [], ["sans-serif", "display"], ["independent"])
add("A2-Type", "https://a2-type.co.uk/", "London", "United Kingdom",
    "Foundry of Henrik Kubel and Scott Williams (A2/SW/HK).",
    "A2-Type is the type foundry of the London design studio A2/SW/HK, run by Henrik Kubel and Scott Williams. It publishes retail families and custom typefaces.",
    [], ["sans-serif", "serif", "display"], ["independent", "design-studio"])
add("OH no Type Co.", "https://ohnotype.co/", None, "United States",
    "James Edmondson's foundry of energetic, characterful typefaces.",
    "OH no Type Co. is the foundry of American type designer James Edmondson, known for expressive families and an approachable voice about type design.",
    ["Obviously", "Degular"], ["sans-serif", "display"], ["independent", "designer"])
add("Sharp Type", "https://www.sharptype.co/", "New York", "United States",
    "New York foundry known for Sharp Grotesk and Ogg.",
    "Sharp Type is a type foundry based in New York, founded by Lucas Sharp. It produces retail and custom typefaces with a strong display sensibility.",
    ["Sharp Grotesk", "Ogg"], ["sans-serif", "serif", "display"], ["independent", "custom-type"])
add("Arrow Type", "https://www.arrowtype.com/", None, "United States",
    "Stephen Nixon's foundry, home of the variable font Recursive.",
    "Arrow Type is the type foundry of Stephen Nixon. Its work includes Recursive, an open-source variable family that moves between sans and monospace.",
    ["Recursive"], ["sans-serif", "monospace"], ["independent", "open-source"], ["variable"])
add("NEUBAU", "https://neubauberlin.com/", "Berlin", "Germany",
    "Stefan Gandl's Berlin studio and foundry (NB typefaces).",
    "NEUBAU is a Berlin design studio and type foundry led by Stefan Gandl, publishing the NB typeface library.",
    ["NB International", "NB Akademie"], ["sans-serif", "grotesk"], ["independent", "design-studio"])
add("Letters from Sweden", "https://lettersfromsweden.se/", None, "Sweden",
    "Swedish foundry making retail and custom typefaces.",
    "Letters from Sweden is a Swedish type foundry producing retail families and custom type for brands and publications.",
    [], ["sans-serif", "serif"], ["independent", "custom-type"])
add("Hoefler&Co.", "https://www.typography.com/", "New York", "United States",
    "American foundry behind Gotham and Mercury, part of Monotype since 2021.",
    "Hoefler&Co. is a type foundry founded by Jonathan Hoefler in New York. Its library includes some of the most widely used American typefaces of recent decades. It became part of Monotype in 2021.",
    ["Gotham", "Mercury", "Archer", "Ideal Sans"], ["sans-serif", "serif"], ["major-foundry"])
add("Linotype", "https://www.linotype.com/", None, "Germany",
    "Historic foundry and library, now part of Monotype.",
    "Linotype is a historic type company whose library includes classics such as Helvetica, Univers, Frutiger and Palatino. It is part of Monotype.",
    ["Helvetica", "Univers", "Frutiger", "Palatino"], ["sans-serif", "serif"], ["major-foundry"])
add("MyFonts", "https://www.myfonts.com/", None, None,
    "Large online marketplace for fonts from many foundries, owned by Monotype.",
    "MyFonts is an online font marketplace distributing typefaces from a very large number of foundries. It is owned by Monotype.",
    [], [], ["distributor"])
add("TypeType", "https://typetype.org/", None, None,
    "Foundry behind the TT typeface families.",
    "TypeType is a type foundry publishing the TT family of typefaces, widely used in branding and interfaces.",
    ["TT Norms", "TT Commons"], ["sans-serif"], ["independent"])
add("Collletttivo", "https://www.collletttivo.it/", None, "Italy",
    "Italian collective publishing open-source typefaces.",
    "Collletttivo is an Italian type collective that publishes open-source typefaces made by its members, free to download and use.",
    [], ["experimental", "display"], ["collective", "open-source"], ["italy"])
add("Open Foundry", "https://open-foundry.com/", None, None,
    "Curated platform showcasing open-source typefaces.",
    "Open Foundry is a platform that collects and presents open-source typefaces with specimens and downloads.",
    [], [], ["open-source", "resource"])
add("Schick Toikka", "https://www.schick-toikka.com/", "Berlin", "Germany",
    "Florian Schick and Lauri Toikka's Berlin foundry.",
    "Schick Toikka is a Berlin type foundry founded by Florian Schick and Lauri Toikka, known for display serifs and custom typefaces.",
    ["Noe Display", "Saol"], ["serif", "display"], ["independent", "custom-type"])
add("Dalton Maag", "https://www.daltonmaag.com/", "London", "United Kingdom",
    "Large independent studio for custom and multi-script type.",
    "Dalton Maag is an independent type studio based in London, best known for custom brand typefaces and wide multi-script language support.",
    ["Aktiv Grotesk", "Ubuntu"], ["sans-serif"], ["independent", "custom-type", "multi-script"])
add("Feliciano Type Foundry", "https://felicianotype.com/", "Lisbon", "Portugal",
    "Mário Feliciano's Lisbon foundry.",
    "Feliciano Type Foundry is the studio of Portuguese type designer Mário Feliciano, publishing text and display families and custom work for publications.",
    [], ["serif", "sans-serif"], ["independent", "designer"])
add("CAST", "https://www.c-a-s-t.com/", None, "Italy",
    "Italian type cooperative publishing typefaces by its members.",
    "CAST is an Italian type foundry organised as a cooperative, publishing typefaces designed by its members and collaborators.",
    [], ["serif", "sans-serif"], ["collective"], ["italy"])
add("Type Foundry Directory (typefoundry.directory)", "https://typefoundry.directory/", None, None,
    "Online directory of type foundries.",
    "An online index of type foundries, useful as a starting point for discovering independent studios.",
    [], [], ["resource"])
add("Type Network", "https://typenetwork.com/type-foundries", None, "United States",
    "Alliance and distributor of independent foundries.",
    "Type Network is a font distribution platform and alliance representing a group of independent type foundries.",
    [], [], ["distributor"])
add("Production Type", "https://productiontype.com/", "Paris", "France",
    "Paris foundry founded by Jean-Baptiste Levée.",
    "Production Type is a digital type design agency based in Paris, founded by Jean-Baptiste Levée, producing retail and custom typefaces.",
    ["Spectral"], ["sans-serif", "serif"], ["independent", "custom-type"])
add("ParaType", "https://www.paratype.com/", None, None,
    "Foundry with a large Cyrillic and Latin library, creator of PT Sans.",
    "ParaType is a type foundry with an extensive library of Cyrillic and Latin typefaces, including the openly licensed PT Sans and PT Serif.",
    ["PT Sans", "PT Serif"], ["sans-serif", "serif"], ["major-foundry", "multi-script"])
add("Typotheque", "https://www.typotheque.com/", "The Hague", "Netherlands",
    "Peter Biľak's foundry, known for multi-script type.",
    "Typotheque is a type foundry based in The Hague, founded by Peter Biľak. It is known for typefaces supporting a wide range of the world's scripts.",
    ["Fedra", "Greta"], ["sans-serif", "serif"], ["independent", "multi-script"])
add("ECAL Typefaces", "https://ecal-typefaces.ch/", "Lausanne", "Switzerland",
    "Typefaces developed within ECAL, the Lausanne art school.",
    "ECAL Typefaces publishes typefaces developed by students and alumni of ECAL (École cantonale d'art de Lausanne).",
    [], ["sans-serif", "experimental"], ["school"], ["swiss"])
add("DJR", "https://djr.com/", None, "United States",
    "David Jonathan Ross's foundry, known for variable and playful type.",
    "DJR is the type foundry of David Jonathan Ross, known for inventive variable fonts and the Font of the Month Club.",
    ["Fit", "Roslindale", "Bungee"], ["display", "sans-serif", "serif"], ["independent", "designer"], ["variable"])
add("type.today", "https://type.today/en", None, None,
    "Type store publishing Cyrillic and Latin typefaces.",
    "type.today is a type store and foundry publishing Cyrillic and Latin typefaces by its own team and invited designers.",
    [], ["sans-serif", "serif"], ["distributor", "multi-script"])
add("Darden Studio", "https://www.dardenstudio.com/", "New York", "United States",
    "Joshua Darden's type studio.",
    "Darden Studio is a type design studio in New York founded by Joshua Darden, producing retail families and custom typefaces.",
    ["Freight", "Jubilat"], ["serif", "sans-serif"], ["independent", "custom-type"])
add("Colophon Foundry", "https://colophon.info/", "London", "United Kingdom",
    "London foundry known for Aperçu and Basis Grotesque.",
    "Colophon Foundry is an independent type foundry, known for families such as Aperçu and Basis Grotesque.",
    ["Aperçu", "Basis Grotesque"], ["sans-serif", "grotesk"], ["independent"])
add("René Bieder", "https://www.renebieder.com/", None, "Germany",
    "German type designer and foundry.",
    "René Bieder is a German type designer publishing his own retail families.",
    ["Campton"], ["sans-serif"], ["independent", "designer"])
add("The Pyte Foundry", "https://thepytefoundry.net/", "Oslo", "Norway",
    "Ellmer Stefan's Oslo foundry.",
    "The Pyte Foundry is the type foundry of designer Ellmer Stefan, based in Oslo.",
    [], ["display", "experimental"], ["independent", "designer"])
add("Future Fonts", "https://www.futurefonts.com/", None, "United States",
    "Platform selling typefaces while they are still in progress.",
    "Future Fonts is a platform where designers release typefaces in progress; buyers get every update as the family grows.",
    [], ["experimental"], ["distributor"])
add("OSP Foundry", "https://osp.kitchen/foundry/", "Brussels", "Belgium",
    "Libre fonts from the design collective Open Source Publishing.",
    "The foundry of Open Source Publishing (OSP), a Brussels design collective that works exclusively with free and open-source software, and releases its fonts under libre licences.",
    [], ["experimental"], ["collective", "open-source"])
add("Luc Devroye — Type design info", "https://luc.devroye.org/fonts.html", None, None,
    "Vast online archive about type designers and foundries.",
    "A long-running encyclopaedic web archive by Luc Devroye covering type designers, foundries and typography resources.",
    [], [], ["resource"])
add("Playtype", "https://playtype.com/", "Copenhagen", "Denmark",
    "Copenhagen foundry connected to the agency e-Types.",
    "Playtype is a type foundry from Copenhagen, created by the branding agency e-Types.",
    [], ["sans-serif"], ["independent", "design-studio"])
add("U.S. Graphics Company", "https://usgraphics.com/", None, "United States",
    "Studio behind the monospaced typeface Berkeley Mono.",
    "U.S. Graphics Company is a design studio known for Berkeley Mono, a monospaced typeface made for programming.",
    ["Berkeley Mono"], ["monospace"], ["design-studio"])
add("Suitcase Type Foundry", "https://www.suitcasetype.com/", "Prague", "Czech Republic",
    "Tomáš Brousil's Prague foundry.",
    "Suitcase Type Foundry is an independent type foundry in Prague founded by Tomáš Brousil, publishing extensive text and display families.",
    [], ["sans-serif", "serif"], ["independent"])
add("A Practice for Everyday Life", "https://apracticeforeverydaylife.com/typefaces", "London", "United Kingdom",
    "London design studio that also publishes its typefaces.",
    "A Practice for Everyday Life is a London graphic design studio. Its typefaces section collects fonts developed within the studio's work.",
    [], [], ["design-studio"])
add("Kontrapunkt Type", "https://type.kontrapunkt.com/en", "Copenhagen", "Denmark",
    "Typefaces from the Danish brand agency Kontrapunkt.",
    "Kontrapunkt Type publishes typefaces from Kontrapunkt, a brand and design agency based in Copenhagen.",
    [], ["sans-serif"], ["design-studio"])
add("DSType", "https://www.dstype.com/", None, "Portugal",
    "Dino dos Santos's Portuguese foundry.",
    "DSType is a Portuguese type foundry founded by Dino dos Santos, publishing text and display typefaces.",
    [], ["serif", "display"], ["independent", "designer"])
add("Weltkern", "https://weltkern.com/", None, "Switzerland",
    "Swiss foundry and publisher of the Weltkern magazine.",
    "Weltkern is a Swiss type foundry that also publishes a magazine about typography and design.",
    [], [], ["independent"], ["swiss"])
add("CoType Foundry", "https://cotypefoundry.com", None, None,
    "Independent foundry publishing the CoFo typeface families.",
    "CoType Foundry is an independent type foundry whose retail families are published under the CoFo prefix.",
    [], ["sans-serif"], ["independent"])
add("Wei Huang", "https://weiweihuanghuang.github.io/", None, None,
    "Type designer, author of the open-source Work Sans.",
    "Portfolio of type designer Wei Huang, whose work includes the open-source family Work Sans.",
    ["Work Sans"], ["sans-serif"], ["designer", "open-source"])
add("R41", "https://www.r41.it/", "Spresiano (TV)", "Italy", None, None, [], [], [], ["italy"], True)
add("Fontwerk", "https://fontwerk.com/en/fonts", None, "Germany",
    "German type foundry publishing retail families by several designers.",
    "Fontwerk is a German type foundry that publishes retail type families by a group of designers.",
    [], ["sans-serif", "serif"], ["independent"])
add("MCKL", "https://www.mckltype.com/", None, "United States",
    "Jeremy Mickel's type foundry.",
    "MCKL is the type foundry of American designer Jeremy Mickel, publishing retail and custom typefaces.",
    [], ["sans-serif", "display"], ["independent", "designer"])
add("Re-Type", "https://www.re-type.com/", None, None,
    "Ramiro Espinoza's type foundry.",
    "Re-Type is the type foundry of designer Ramiro Espinoza, publishing retail families and revivals.",
    [], ["serif", "sans-serif"], ["independent", "designer"])
add("Typecache — font clusters", "https://typecache.com/font-clusters/15/", None, None,
    "Online archive indexing type foundries and fonts.",
    "Typecache is an online archive of type foundries and typefaces, organised in browsable clusters.",
    [], [], ["resource"])

# ---- Listed by the curator, profile to complete ---------------------------
REVIEW = [
    ("fonts.xyz", "https://www.fonts.xyz/"), ("26a1", "https://26a1.xyz/"),
    ("Supercontinente", "https://supercontinente.com"), ("Elias Hanzer", "https://eliashanzer.com"),
    ("Typekiosk", "https://typekiosk.smuss.studio"), ("Camelot Typefaces", "https://camelot-typefaces.com"),
    ("Wise Type", "https://wisetype.nl/"), ("Han Li", "https://type.hanli.eu"),
    ("Jack Niblett", "https://jackniblett.xyz"), ("Bureau Brut", "https://bureaubrut.com/"),
    ("Typeby", "https://www.typeby.com"), ("Narrow Type", "https://narrowtype.com/"),
    ("Regular Lines", "https://www.regularlines.com/"), ("Formula Type", "https://formulatype.com/"),
    ("Newglyph", "https://newglyph.com/"), ("Type Department", "https://type-department.com/"),
    ("Contemporary Type", "https://contemporarytype.com/"), ("Alt TF", "https://alt-tf.com/"),
    ("Omnitype", "https://omnitype.ch/"), ("Visual Folder (Mario)", "https://mario.visualfolder.xyz/"),
    ("Blaze Type", "https://blazetype.eu/"), ("Superior Type", "https://superiortype.com/"),
    ("Plain Form", "https://plain-form.com/"), ("Tightype", "https://tightype.com/"),
    ("Silk Type", "https://silktype.co/"), ("Nikolas Type", "https://www.nikolastype.com/"),
    ("Type-01", "https://type-01.com/"), ("Schrifteria", "https://schrifteria.xyz/"),
    ("Bruta Types", "http://www.brutatypes.com/"), ("Nodo Type Foundry", "https://nodotypefoundry.com/"),
    ("Outline Online", "https://www.outline-online.com/"), ("PFA Typefaces", "https://pfa-typefaces.com/"),
    ("Superness", "https://www.superness.info/"), ("Off-Type", "https://off-type.com/"),
    ("Fonderie Bretagne", "https://fonderiebretagne.fr/"), ("Order — OTF", "https://order.design/otf"),
    ("Lift Type", "https://www.lift-type.fr/"), ("Contrast Foundry", "https://contrastfoundry.com/"),
    ("Edito Type", "https://edito-type.com/"), ("Weekend Type", "https://weekendtype.xyz"),
    ("Typeji", "https://www.typeji.com/"), ("fa-fa-fa", "https://fa-fa-fa.xyz/"),
    ("Typografische", "https://www.typografische.com/"), ("DDOTT", "https://ddott.net/"),
    ("Maxitype", "https://maxitype.com/"), ("Overtype Foundry", "https://www.overtypefoundry.com/"),
    ("Studio Drama", "https://studio-drama.com/projects"), ("East of Rome", "https://www.eastofrome.com/"),
    ("Groteskly", "https://groteskly.xyz/"), ("Sale Character", "https://www.salecharacter.com/"),
    ("Type of Feeling", "https://typeoffeeling.com/"), ("Giulia Zanzarella", "https://giuliazanzarella.com/"),
    ("Interval Type", "https://intervaltype.com/"), ("Socio Type", "https://socio-type.com/"),
    ("Mass-Driver", "https://mass-driver.com/"), ("All Caps Type", "https://www.allcapstype.com/"),
    ("Spoke Type", "https://www.spoketype.com/"), ("Sam de Groot", "https://www.samdegroot.nl/"),
    ("The Designers Foundry", "https://www.thedesignersfoundry.com/"), ("Typefaces.pizza", "https://typefaces.pizza/"),
    ("CC Type", "https://cctype.com/"), ("Not Your Type", "https://www.notyourtype.nl/"),
    ("Giulia Boggio", "https://www.giuliaboggio.xyz/"), ("British Standard Type", "https://www.britishstandardtype.xyz/"),
    ("Kimera", "https://kimeracorp.eu/"), ("Fonts from Folch", "http://www.fontsfromfolch.com/"),
    ("Matter of Sorts", "http://matterofsorts.com/"), ("Due Studio", "https://www.due-studio.com/"),
    ("HAL Typefaces", "https://haltypefaces.com/"), ("NaN", "https://www.nan.xyz/fonts/"),
    ("Apex Type Foundry", "https://apextypefoundry.com/"), ("Robert Janes", "https://robertjanes.com/"),
    ("Out of the Dark", "https://outofthedark.swiss/"), ("Boulevard Type", "https://www.boulevardtype.com/"),
    ("Jen Wagner", "https://jenwagner.co/"), ("Approx Type", "https://www.approxtype.com/"),
    ("Metis Foundry", "https://metis-foundry.com/"), ("Renegade Fonts", "https://www.renegadefonts.com/"),
    ("Rip Type", "https://www.riptype.xyz/"), ("Family Type", "https://www.familytype.co/"),
    ("Firm", "https://firm.gs/"), ("Counter-Forms", "https://counter-forms.com/"),
    ("July Type", "https://www.julytype.com/"), ("J-LTF", "https://j-ltf.com/"),
    ("Daytona Mess", "https://daytonamess.com/"), ("Jan Henrik Arnold", "https://janhenrikarnold.de/"),
    ("Source Type", "https://www.sourcetype.com/"), ("Faire Type", "https://www.fairetype.com/"),
    ("Formagari", "https://formagari.com/"), ("Letters Et Al.", "https://www.lettersetal.co.uk/"),
    ("HB Type", "https://www.hbtype.com/"), ("Marcel Saidov", "https://www.marcelsaidov.de/"),
    ("Extraset", "https://extraset.ch/page-typefaces/"), ("Kaj Lehmann", "https://kajlehmann.ch/"),
    ("Alle Vongole", "https://www.allevongole.com/"), ("Léon Hugues", "https://leonhugues.com/"),
    ("Yellow Type", "https://www.yellowtype.com/"), ("Typokompanii", "https://www.typokompanii.com/"),
    ("Typonegative", "https://typonegative.online/"), ("Typefolder", "https://typefolder.com/"),
    ("Hold On Type", "https://holdontype.design/"), ("Dumdum Studio", "https://dumdum.studio/"),
    ("Arcotype", "https://www.arcoty.pe/"), ("Typoclast", "https://typoclast.com/"),
    ("Dein Waller", "https://deinwaller.com/"), ("Gruppo Due", "https://gruppo-due.com/"),
    ("Chill Type", "https://chilltype.com/"), ("Typofel", "https://typofel.xyz/"),
    ("BSPK", "https://www.bspk.xyz/"), ("Fuerte Type", "https://www.fuertetype.com/"),
    ("Comma Type", "https://commatype.com/"), ("Samira Schneuwly", "https://samiraschneuwly.ch/"),
    ("Fred's Fonts", "https://fredsfonts.com/"), ("OTT Foundry", "https://ott-foundry.com/"),
    ("MZ Type", "https://mztype.ch/"), ("Maria Vittoria Navati", "https://mariavittorianavati.com/"),
    ("Pittogramma", "https://pittogramma.xyz/"), ("Different Meanings", "https://www.different-meanings.com/"),
    ("BVH Type", "https://bvhtype.com/"), ("Universal Sans", "https://www.universalsans.com/"),
    ("Jahn Koutrios", "https://jahnkoutrios.ch/"), ("Scott Vander Zee", "http://www.scott-vanderzee.com/typefaces"),
    ("Ritmo Type", "https://www.ritmotype.com/"), ("Pils Type", "https://pilstype.com/"),
    ("KH Type", "https://khtype.com/"), ("Alfa Type", "https://www.alfatypefonts.com/"),
    ("Typozon", "https://typozon.xyz/"), ("21Type", "https://21type.com/"),
    ("Detail TF", "https://detail.tf/"), ("Vanilla Type", "https://www.vanillatype.com/"),
    ("Luzi Type", "https://luzi-type.ch/"), ("Alex Lescieux", "https://www.alexlescieux.com/"),
    ("Abyme", "https://www.abyme.net/"), ("Primary Foundry", "https://primary-foundry.com/"),
    ("RSZ Type", "https://www.rsztype.com/"), ("Peregrin Studio", "https://peregrinstudio.com/"),
    ("Orlando Brunner", "https://www.orlandobrunner.com/Typefaces.html"), ("Jacob Tegel", "https://jacobtegel.com/index/"),
    ("S-M", "https://s-m.nu/"), ("Blast Foundry", "https://blast-foundry.com/"),
    ("Reset Type", "https://www.reset-type.com/"), ("Hypersand Studio", "https://hypersand.studio/shop/"),
    ("Weizhong", "https://weizhong.xyz/"), ("Victor Gérard", "https://victorgerard.fr/"),
]
for name, url in REVIEW:
    add(name, url, review=True)
