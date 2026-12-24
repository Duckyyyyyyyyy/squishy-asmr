import * as T from '../../lib/three.js';
import { C, clamp, hash, smooth } from '../../lib/util.js';
import { deco } from '../../render/deco.js';
import { blobs, nearest, spots, star } from '../../shapes/geometry.js';

/* the calico cat, rebuilt to look like the real cat in Ducky's photos.
   Her face colours are sampled from the clearest front photo, lined up on her eyes and mouth; her eyes use the real eye
   from that photo; a coat of short fur is drawn as thin shells over the body; whiskers taper like real ones. */
const CATFACE = {
  nz: 61,
  ny: 56,
  Z0: -0.36,
  Y0: 0.12,
  st: 0.012,
  s: '150b03120803120a051f19153c3c3f45464c3d3d403130344e4e543131343634324c4a487673737c7a79807e7d8c898b8783818884838a88848986818d8a87918e8c95929396949195918c918b8390887b908675978d7c9a93839b9386a09a90a29c939f988da29a8fa39d94a8a299a8a298a29c909b94899b948c938877958977948977aaacaea9adb5c0cee2bdcadf787b8468616c6a4b47603e364e261775677483767e522511602e1b734f446656572d200f31200e160e06120903120904130b07242121393a3e5250573b3c422f2e3249494d4b49466764627976758280807b78777e7a788580807f7a778b89888785838988858c8b898a86848a86818b8477867d6f8a7e6e8c806e958977928671978f7e9f988da19b919d978c9d978c9c968ba39d94aaa5a0a9a69fa09b91a19e988d806e887a67887c688c8c86909191b3bfd1a4abb5868a9b5f4b4d5f34236c4d457a6e757966655b311f5f35228166655f31164a2b162e1d0e4137311a140c2a241e130a05110806140e0c2a2b2c42444855575d3b3b3f39373a615f5d625f5c6f6b6a7f7c7c858484807e7c87858684817f888584848283817f7f7f7d7d837f7f847d7683796b847a6a7f71608a7d6b8e806c90826e9589759d9688a09a908e887f676058837a709e988daaa6a0aeaca8acaaa8a5a29e968c7f8e826fa0a1a1817d778086918e97a7b6c5dd8184915d433a7e6560887b7f847376653f317050426f51476936166332174f321f40352c3224161a130d140c051b1511221b161108051c191a45494c404247535254464342524c4575716f7d7a7b7c79797572718280817f7c7c8785867f7c7d8583847d79787a757179736f78716a7e73657f73607464527c6d578978668a7c6a8e826e998f809b938667615b29231d6961579c968ba39d95aaa8a5aeadafaaa8a89792879a97906b645c888d9c97a3b6747d909ea7bc89858d81716f9a8e8e9a8b865c3b317e6a675f3c2f61321b713c1f592c15472e1f423a343b2d21050205191715170f0b110a042623221912122121253e3e443c3b3c534f5049443d504b45615f5d706e6d6967675c595b7b797b757270807e7e7e7c7c87828187838079716a73675e75695f776a5874635277665581715d8a7a678c7e6c948879978e7f4b45431b1613706862948a7c9a93859f9a93a5a2a0a5a3a49e9c998f92978e959fa2afc86a778d444a55797f8c99989da4a2a7b6afaaa6958398929998826c9b7f648d694677442462341a5b4f503d31263c30250804040201020302021f1c1a140e0a15120f2f2b2a1c151527211c3f3c374c4a4a25211e4242433f3c3b514e4f67656a5f5c5c7271717774758684848e8b878a83788a7f707c70676a5b546b5c5274625373614f79675582705d8978668c7f708a80734843422b26266058538b80709284709b9080aba8a7aaabafb0b7c79398a395a0b67d8ba03e4147494c55969ead9f9791bdb8c0b7a994c0b4a8988371b6a088c0aa8f9f83628156357e62503f33293e32273d312627201a160d0a0a05020400010d0c0c201b191e1716312d27312a21150f0c1d1e1f58595c35312e3635362b292b2e2e2f6b6b6c6e6c6c7b787885807e80786e84766685786a887a6f7f706866564d68564a72614f7563537d6c5d83716487776f6a5e58211b193e3634776d68887a6a8f816d9d9283a4a099b4bdcda0a7b18791a48996ad4a4e5a5f626e565d6d585b5e9398aab6afac9f8a7785705e7e665782685790786478564593776a806d5f41352c3f33293f33291a0f071a120b2d28231109040903010f0a07272321231b12271f1a33302e1a161307060628292c6262652c2a273f3f3e42413f7d7c7d878587837e7b736858786b587f72637f72668172687b6a645f4c4369574b705e547a685e7e6d6574645d3a34312e272655484387796f8a7a6b978a77a2998da29b91a8a6a3aaacafb2c2dd7f86957f8da01f20227077807e8a9f8493a55d545b816f6f765f636346425f403b62443a6c565467534d5a4b3d40342b40352b41362c1a0f09170f06160e0717110d2a27261f1916140e0b1f1a192a27230a06050d0a0a3030332927240a090a47484e5b5c5c5858576e6c6b7b77776f686272685d7264547564567e706480716886766f74625c65524c6f5c5b72605b84746d6c605c4038373c342f796b648a7b6f9081718d7f6ba3988bbdbdbaaeaaa4c1cde1b4c0d2474c543a3b3d9ba7c08392ac2d2e343237453c3e457569766a4d506c4f5063454276666b5e4545624c45473c3342382e41362c42372d1a0f09180f06160d07150d07130b060f08061a18172d2d2b221d1924211f1714120301030a0609212326353533302f2c6a696e716f6f8280805149434c45443b342d665c537466587263557e6c6588787375635e6a56576d5e60665b5b5a51524137367265608171668b7c6d8776609c907dafa8a0b8b9bab1ada9bfc0bcb5c1d1979fafb1c3e3404957151415414a5822222b393a427d788d6f5b6271595a8c849465515569545753453e473c3144392f43382e44392f1c110a190f07160e06140c06110a06100807120b0b0a07090604060c0c0d2121234242461f1c1b0706070806061010112e2e315553546a635f645b5219120d161412161411403a32584e4081766e7f7067887875725f5e291b191f1517271b1676676284746c8372648a7a6794826c9e927ea19684a39681bdb7a6d7e2ebbac7de7c889d2e323b2d2e33414b5a17181c2a2b332d2f367d7d8ea2a3ba9c9bb58f899c7f768671646d504640473d31463b31453a3144392f190f071b100a181009150c07110a070e0706110a0a0a060605030505020405030505030506050735373a4648471f1c1a211f1d5b5956665d564f453552493d35322f0b0b0b15120f1d19145d52487566577d6c638675736f5e5f2f1c1e6d5c587d6b657f6e648674648877628f7d66998c73b6ae9dd5dbded3d8dec0c2beb5c5dc211f2461697723262f1b1a1d2a2a3225252a6167718a93a99898b19b99b48e899c7b727e5f54574a4138493e33493e35483d3440352a0d0602211d19160d07150d09110a070e0705120b0b0b07090402040402040402040402050503070402050706062d2d2e4c4c4f3838366a635d695c50534736453b2f28241c19150e2a251a524a3d6a5b4a7462507b69608573715133337965607b69627f6d6282705d9a8d77aea491cfcdc5dbe1e5c0bdbcaea38ed3dadfacbcd54f54631414132624265357626a74883a424f2c2e356464738d89a08178867c696f6a595d5148424c433b4a41384a3f34493e353e3329140b05201c17090101090301150f0c100907140d0c0f0a0902020302000203010303010403010504040709070a100f1215151621222447423b5f554a6e6558554836423829302a22423e364f47386e604d7b6a5878665c7e6b664d2c2c7864607e6c648878689d927faea69dcfcdc7cac9c7ada193b4a897d8dfe6d7e4fb8d94a08791a18493ad383e4b1b1c221b1b211e1f2523242b35363d63575d6d545369535061565550473f4e453d4d43384a41364a3f3442372d190e07180e09080103050000181212150e0d150f0e130d0c030103030103030105010104030105030306050307121114161515272525443f324a3f2c544837786d5e6c624f564b38483f344c483d554b3b75645384756575605d5c3635745b58958b87a79e97aba299bebbb5b9b6b5a99c88cfcec4dfe5eddce4f0c7c8c9818b9941454f15161c1c1c241b1b2320212721222932353e2d303460505467585a5e54555f575652494350473f4f453b4c44384b433743382e190e07150a04110a090d0705150e0d130b0a16100f110b0a0202030200040301050402040402060503070503070f0e1126272b27272943403d61564a605343594b35736655837865969185848177483c2762503d7561546d524d6a4443724f4b938684b7b1acb4aca1bab8afcbccc7dee3e1dde7eed2d0cdd6d8d0d0d6d977808f292e3c191b231a1c231f2026202127282931292c34303133645c62666167645f655e5656564d4753494250463c4e463b4c443841382c1a0f09160b04130b07120a06120909110807150c0c0f09090202040202050301050402060503070402060402060301050b0b0c0e0d113e3c38554b3b695b4e7266557669568f8373aba1909f968654442d55452f5e473d64433d754f4e77524d86706daea5a1d5d0c5dcdfdedcdfdcdadcd8d0cdc4d7dddee0e8f2c9d4e27782983c404a1b1b211c1c231b1b2120212722232a27292f32333c6160686b69736a666f5f585a574d47554c4552494250483d4d453a43392c1a0f09160c05140b071209091209091109091a1213100a0902020503030607050a0301050302060201050301050f0e110605060b0a0b3f3a34574c3b6757467f7463918677a5998ea79c8dafa8a14a382447362a4a39335639336a4542754d47856c6e7e6b6abfb4aadbd9cfdedfd8dadad4dce0dde2ecfbd9e5fac2d3ee7988a52f344320222b18181e1f20271e1e24292a322a2c342d2f364b4b507673806a67715d5755594f4a574d47554b43534b4050483e4b40311a0f09170c05150b05130a07100706140b0b150d0d150f0d050305040205050307030205020205030306030306060405151513191a1a2b2926615c526e6250928574b8afaaaba196bab2a88f82774a38294835332d1a1c22121232221f65423b644b4660464592807fd4d2d1dbd8cedcdfd8e2ebf5d4e4ffa3b3d793a3c23f475b474c5e3c404d2e323c2a2c3428293130323c2e30382a2b335a59587371766663685d56535b514a594f47554c43544c42524a405c503e1a110a170c05160c07130b05130c0a120b0a150e0d100a090503060403060402050302060303060404060604060c0c0d0906093434362a292b4642377c7160a49888c1bbb1cac8c69887706b58484a342d402a262c19191507091610132a1e19604842593c38715555a6a0a8d4cec2d6dde699a7c2717f9d7d8fb05e69817d89a54950633b40522b2f3821242a31333d2b2d362f313a292a316663628182805f5c5c5d554f5c524b594f47584e46554c43524a3f6d625027241e150e07130a04140c061b1613120a0a130c0c110b0b0402050202050201040202050202050403050b0a0d0707090a080b0a080929282c6064658d8c87a29885bbb1a4c5bdb5b6a5908a765d6a5647382521170f0b110a0a201f251f1c1f261f21412e2c3f342fa69d99d4d8dd67738859667d6a78958998ba808fae777f976a748d626d8b3a40502f323d2d2f3a33353e3b3e48383b43918e86a9aba9625e5f635b575c524b5c524b5a5048554c43534a408a7e6a221e19140d090c0302150d0a1c17141108071009090c080905030503020404040702020502020304020504030608060b07070a13101245434464676e7b818ba4abb7bfb7a8c5b9afa38f75a48e6eb9b0ad1f1a191d1a1e33353e323543393e4a373b46313137313034b1bcdd727c9350596e55617966738f707c998291af626c885961765e6476666d80484d604a4f5f444957353842464b54b8b6ad7e7f81625e5c5f564f5e544d5d534c5c524b564c444f473a9f927e1d130a150c051008031a140f1f1b170f0605140c0b0c080609060705030505030702010202020304020603030606060a13121225252724252b24242c687083626a7b4f525ca9a2a59c8671b19b849a856f3c393c4a4f623e44554047574e546a4a52657684a36a7189494d5f4f586d606b885d67836a738b616a803f43545258676b6f7e9da5b77b808b7176854a4f634b5062484d5e52555eacaba9646262615a565f564f5f564f5e544d5c524b564e454d4536ad9f8d1d11071c110a140a051f1a16211f1d110905150d0a171011110d0b07050707050707050706040607050a0a0a0c0c0b0d0f0e0d16141428261e4944404e5160636e8562697d696a75a19389c1b2a0856d53574d44383d4b4d5467626d86727d9c9caccd8796b48492ad2a2a32474e5d636d87686e8663687d5f5d627e7c6b696867686d795b63754f566a485068444a5e51566b555e78747679898887666260635b576158526057505e544d5b514a554c444f4637b6ab991d11071e130c130a051c16131e1916100804150d0b150d0c0c090a0a080b0a090c0a090c0a080b0a090c0a080b0f0f112f25195f5036726850c8c6a9b6ab80655b4252586e666c80706e76a48f78a3917751473b201e23545c6f67739068728f65718f65718e717e982c2e3433323c757d93767886aca480dce7c5caddd0d2dfd2cfd1c58a8c9b4a4d5d4c52634a4f643b404f50566b84878b7574796a6464655d586158525f564f5e544d5c524b554c40554c3bbeb2a11d12071c11091109051e1712181412100705150d0b150f0d0905070d0a0d100d0e110e110a080b0a080b0a090b1b16114237224139242d2e2742515fa2a898b0ad8b665c453131434b4d5caa9b88b8ab994037311c1619373b474a536759637c4e566f626d83383b4423222638373c66687bafa683d1dac69bb1ba3746547b898fbdc7cfbcbfc96e758e616a81484d625a637c474c5d8084895f5e67716c70665f5b6259535f564f5e544d5c524a554b3f645c48c1b6a529241c1b110a140b062b25211b161210070619100c0f0a0a0503060c080b0f0c0d100d110c0b0e0b0a0d110f12291e12352a1524221b0a0b130a0b152a333f868f85453b25150e0732303a868489c1bfba97958f2b2b3425262d2d303b383e4c3f424c6c747e2a292e3130354e4d566e6c6abfc6b0a9b9c21724360c0f1e060a1685949db2b2bc75788c717b913f425252586e60677971727b3f3b3e625e5c655d5a615a535f564f5e544c5b5147554b3e807562c6bba836373411090418100934302b18130f10080618100c0803050503060d080b120e0e1815150c0c0d0b0a0d0f0e0f2d21123529140706070404090d0f191419292a3440342b1d1b10041914162c282cc8d0d8c1c5c7302e3130343f2c2e3b373b45b0b2b475787c312f37302e374c4c57554f46a1adac53657f0d111e181d2f0e132347505a8e92947f82916b748c4f546752576b6f7685686c74302e325e5957645c58625a545f564f5e544b5a5046564c409b907dcac0ae2a28240c0302120a042c282217110f1108061c130e0d08070402050d090b14100f130e0f0f0c0e0b0a0d0c0b0e211a0d3d2e160805070302090a09111115230e121d3534331b100609040526232999a2b4c1cad72a282c1c1a1f15141a444b56d4d8d8ccd0d13d3c44302e3844455233281e4b4b43090c190b0e1d0c10210b10214a4e524c45358a91a760687c4a4e606c7387646a7b424040302c2c585455655d5a6259546057505e544b574d43554c3faca18fcdc3b01f170f0c0302160e072b252115100c1109051e15110c07070a0506150e0e1d16161511121a16160d0c0f0c0d0d130e0c3c2d122d220e0201070403090b0c1515171f242224120a040a06061c1b222f323a99a1b5484c541b1b21120f1330323cb6becadfe5e950525c312f3c3b3c4a281f1c4035220b0d0e0506120e0f1b15171e68696853493d6a6b793f44544c516370768b6d707e3a3334332d2b4e4b4d655f5b6159555f564f5e544d574d435a5046b4aa9ccdc3af2821190f05041f160f352f2a150f0a140a0731241e190f0c10080918100f2a1e1c1f1716201b1c130e110d0d0d110e1122180c3f2f11231a0e0f0c0e42474f5156651f19140603050a080a18161c1d1e243f414c30353f3537441e1e24373a438b94a6d5e0eb767b8727262e3637422b2d353b2e1d423a27272321727c8d7d8596929bae4843445458674e54656c75897f8799514d573128254a4544342824716f6e645f5b5f564e5c524b554c42635a4dbdb4a5cdc3b0262019110605241b1339342f170f0a150b0738272248352d1108072014123828292f2323181214171316141113120f1114121221170a3627122d20155a60712a23220f0a090705070a080b14131a15151a13141b1c1f262e313d494f5f555d76676f839da6bd5b606e201f252f2f3826272d1210133a301d3f322459575b5b54543c3a3e5251584a4f5c5b616e757c8e5859654d474d3c32344f484b8a89939db1c47578755e574e595148554b3f61584ab8b0a0d4cbbd28232112050320170e36312d19100c160d09422f27543e362717123b2925432f2e3929273125231b181719171a1b191c1310120f0d0f0e0807160f0a110a090a07050b090c060406151416100f130e0d110f0e14191a21434858464c62525c75363b4b74778150556018181d2423263230361a161a17131615100e18110a2119155150554a4e5d464c554e525d74788357545b453d3f41373a3f353668646babc4e0a1b9d47f898d5b534b51493b766e62cdc7c0d1ccbf2c2e2d120704251c13302b2519100c180d0943302a533c364a34314c3838473232432e2c4a373129201d251f221f1c211c1a1f120e12140f12131012100e110a080b0b080a100c0d3c3b3e0e0c120806090c0b1125262d343846535a7049526a292d3651545e686d7817161c24242a211e231c1a1f26262c1a15163533363a3c443f444d40444f4a4c585a5d6a5e5e676c6a714943453d3234463b3d4b4142808e9fadcfefa6c5e395a6b56d6b648a867bdad8d9d4cfc13f45451408032b231a35322c1c120d1a0f0b402f2a513a354d373447302e432c2b553e3845312c2f1f1c271f2118161b1b191e2022291b1c221e1c2223242c2223252e2e3141454c1514190a080b09070a0806093438422f333e575e762f36483037463f434c878fa331333c15111537373b57585e2525293839435d616c61656f555b64555a6d4348545b5c62443e3f453e3f3e3637362c2b473d3e5044464b4744abccedabceefaccdeea7bed68f969790928ca0a09b2f2f2c160b053d362f3a37331b110d190e0a4e3b37503935553d3a513a35533b345b413c46332e3924212a1e1b2420221a181c23242d30333d3a3e4c5e62707177894a4d5d1c1c231412150d0b0e0a080b15151a42474f21242e69738d394054202435484d576a717d3d414d37373d8b909d7d80885c5e6b7c818ca2abbe7f8694585d6e3d414e3e3f4a3534385a5458544c5050484d403837534a4d5b4f546558589eb7cfaccfefaed0f1aed0efadcbe8a2b9d088979f19140d1a0f09403d353b373419100e180e0958413e58423f59423d583f3765473c6f4d425f423855372f3d2622251c1b17151a2729322e323c5157686a758f565f742d2f3c2627312020261513160e0e121d1d221d1e262729335a637b393e551517244a4f5f919caf33363c5b5e68767c886869705f626caab7cfb6c3da667083535b6b45474f3631363c373a4b4748544c4f4a4143473d3c524a4b6a6066706363797b7fabceefadd0f1aed0f1afd1f0b0d1f0b0cff1110702180d063f3934332f2b1a110f281a1657403a5e49445d453f674b4278574d8563557651485f3a344a2f2c20191915121520202621242d373d4e3d45553d43533437442e313c3236401f21291413170c0c1221252c21242c2a303d3d45562326333a3f4d99a9c23739404a4c5a62666e70737c77808f8994a89aa7c1808ca12021251e1a1b332f31453e40564d54685f65756c73756f7760585d64595d7163687c6f6aaccfefaccff0afd1f0b0d0f0b1d1f1b2d2f5140903150a0438332f29241f1a12113f2f27573f3a5c47426048426c4f457d5d5087685879564b59372f3f2a24251c1e17111418161a1a181d18181d3f465641485730323e4d53644046554d576b23232b1c1d25272b351f202b272a354d566b3c4250484e5e7e8ca66b72846e778b77809179828f8691a7535a6a1f2024393e471a171a241e1e2c2726403a3c534b50635a5f756d757a7279756d737e737b71626a7d6966a9bdd1adcff0aed0f1afcfefb1d1f1b1d1f3160c06140b04352f2b211c1717120e58473c5e46425e4843684c4275564a826357785c536d544d4f37323a2722281e1f150d0e120a0d0e070a110f1322242f31354240455567728741485864708b5b637c424858373d4c2629352b2f384f596b4f586b545c6d7580979fadc88190aa7a8599939fba676e7f464c5a28282f1b191d1712152b2626403837524b4e665c626d636a817b849694a39e9eaf7f778074656d7d67689a8c83adcff1adceeeafcfefb1d1f1b1d1f3150c071f160e413d3b211c1718130f634e485f4643604a457453468562567b5a4d674c44573c344a342c392924191011170f11150d0e120a0d1410161a1b2416161d373c47576475485060606e856773876874874a4f604a5263596675a6bdd99fb6ceadc5e195a9c2a7bcde6d7c94606c7f8292aa575d683e424a2321271f1b1f1812121c17173f373861575c6b62656d6466787076877f888c858c867d8378696e7b64688f736bafcfedaeceeeb0d0f0b2d2f5b1d3f5150903251a144a47451f1a172118166750485d443f5f46427f5d528f6d6086645760433753393133211b180f0c1e16171910111a1112150f121e1b1e302f2e4b515a8497a9a0b9d19aadc8a5bed8a4c1d8b7d6f695adc6abc5dfb7d3efcae9ffc9e6ffceecffcae7ffbdd7f67484915562667c8c9c535e625f6b733b3c42322f362922231f1817342b2a655c60887f848f888c98929ba29ba8a9a2b29d96a381747880696b8a6965b0c4dab0d0f0b1d1f3b1d1f3b3d3f61508022218114441401c1514281d1b614a43614844634b4482665a8464566d51444e352b3a29232e25253430351c1617170e0e1c120e3a35344a423c5e514a848d96bedbfac3e4ffc0e4ffc4e5ffc9ebffc6e7ffcbebffceeeffcbeaffcdebffcceaffceecffcdebffcae5ff70848c59696b5e6b6f596b7063767b7383894b5358363736454143302a29544c4e70676b959098a39daaa098a49f98a0958b9492878e836c6d896764a8a4aab1d1f0b1d1f1b2d2f5b2d2f5160a041e130c3a35311a11112f231e624a44664e4a69514c6a524c614b404e3831442e26362723201716191112160d0d150b0b291f1c37302d5a4a3d5e5047a0b1c4c8e7ffcbedffc6e7ffcaebffcbedffc9eaffceedffceedffceeeffceecffceecffcfedffceecffc4e2ff667c7e5c6e6f5969686a7e8664787b667a7d5f73764a525472747e423f3f504b4b7873778a878c989298a09aa3a9a3afbbbacda7a4b68872768163609f8a84b1d1f3b1d1f3b2d2f5b2d3f61509041f150e352f2b1c1314352a23664b44664e4a674f4a614b435c493e4430293b2b242a1e1a231b1a1e1515180f0f1e14132b211d30261e5847385c4c3eaec2d9cbecffcceeffcaecffcaebffcbedffcaecffceedffcfeeffcfedffcfedffcfedffceecffcdebffbfddfd5e71715c6e6f5a6c6d8599a75d707363777973878c6073755a686b2626225c5a5f6c6b6f949296afaeb7b4b4c5b4b2c0b5b6c4bab7c99584878f716a94796fb2d2f2b1d3f5b3d3f6b2d3f7150906251c153b36321c13133f322a684d46654d48674f4854433d4d3e373f2e2a3528232a201e2a2222241b171a100c302724291c162f231b5b4a3c5b4c3fb4cce7cef0ffcceeffcceeffcaebffcbedffcceeffcff0ffceedffceecffcfedffcfedffceecffceecffbad8f6596d6c5b6d6e596c6d66777c5d70715e71735f73757d92986073754f595b231b1d67666e97999f8f9096b6b8c8c6cbdcbfc1d6b1a8b4ab999c987973917167b4d2f0b2d4f6b2d3f8b3d4f9180c0b3027224a46441d1311463732654b436248436a545051413d392a273124212a1d19231713291e1a1a0e0c2e25232b1e1a291b1632251e5c4b3c5c4c3fbdd6f2cef0ffcdefffcdf0ffc9e9ffcceeffceefffd0efffcae9ffcdecffd2f0ffd0eeffcfedffcfedffb4d2ee576a6b5a6c6d586a6b56696a6a7f855d70715f7274617476768b906477794a545523201e454040767174979399b7b2b8cac8d6c4beceb6a3a69b7c76997971b4cadeb4d4f7b4d5fab4d6fb1a0e0e2e261f5453551f13113528245d473f58403b56453f4b3b383427242f231e2a1c1730251f2218152015142f241e2c1e172a1c153629225b4b3a6a6056c0ddfdcdefffcef0ffcceeffcae9ffceedffcfeeffcfeeffc5e4ffccebffd2f0ffd0eeffcfedffd0edffb0cbe5586a6b596b6c596b6c576a6b73888e5d71705f72745f73756175776a7e81697e7f4a55562b28275f585b8d8888b4aeb2c2b9c1bdaab0beabaca5878198766fb0bbc7b3d4f7b4d5fab5d7fd1a0f0e3d39358c9bb61f161433282357443d4638353e302e392d2b2b201d251a142c201c2419161f1411342b272c1e152d1f162c1e173c2f256355475d4f40c4e1ffcdefffcef0ffcdefffc8e6ffcfeeffd0efffcbeaffbfdeffccebffd1efffd1efffd0eeffcdebffa5c1d6576a6b586b6c576a6b596c6d5c706f5e72735f73755f73755f737565797c697d80677b7e505d60423f42a9a5aab7b3b5c2b5bcbfaeb2bfacaeab928d9d7c75acaeb4b3d4f8b4d5fab5d7fe1b100d5d5f5ea0b6d62016162419163a302c2c25213328263023212c221d271c172317141c110e352c292c1e142e1e162e20172c1e1541372a66574c5d4e3cc6e4ffcef0ffcef0ffcdefffc4e5ffcfeeffcfeeffc9e8ffbbdbf8cdecffd1efffd2f0ffcfedffd1ecff9db8c956696a586b6c586b6c5a6d6e5b6f6f6e83875f72746175775f73755f73756276786a7e816b808557656a919297b2b0b6c7c4cdbfaeb1c2b0b6aa928e95766ea8a1a4b4d4f9b3d4f9b4d6fe20160f909faca0b8d62017161d12121e1513271d192a1f1c291d19261a151f15121f15142a201b2d20172c1e152f1f172c1e152a1c13574d445b4b3b584938c7e6ffcdefffcef0ffcceeffc3e4ffceedffceedffc3e2ffb8d8efcfeeffd1efffd1efffcfedffd1edff90aab8576a6b586b6c586b6c5b6e6f5a6d6e6175775d72736074766074765f73756175776377796f848871878d6472799b9da68a878db4a4a9aa9390a88f8b95776eadadb0b4d7feb4d5fab4d6fe241a13b4c9e596adc42217191e130e150d0d211814201813231a151d1412160e0f251b1630231a2d1f162e1e162e1e162d1d1540383244392d574837554938cae9ffcef0ffcdefffcceeffc7e8ffceedffcceeffbeddfebad9f2cfeeffd2f0ffd1efffcfedffcfebff839ca656696a576a6b596c6d5a6d6e5a6d6e5b6e6f677d7f5f73755f73756074765f737561757763777971868d758e98707e8b5d64688b8991ac96919a7e739e847bb2b5b8b3d3f7b4d5fdb5d7ff231912b7d0ef8a9eb222171720130e100705140c0b110c0a130e0c0d08061e151230231a2f21192e1f172f2016301f174038332a1f19483a2c564637554c3acbebffcef0ffcceeffcbedffcaebffcceeffceedffbad9f8b9d6f0d0f0ffd1efffd0eeffcfedffceeaff7a9198556767576a6b596c6d596c6d586b6c5c6f705e72745f72745f72745f73755f737561757762767865797c738a907d94a1859eac5e676e898486c2b5adbfbab7aebac4b0d0f0b4d5fbb4d6ff1f150fb0c8e77c8d9d2218172115112017120e0a060b08050d09062119132d21173022193021172c1d132f20143e332c31241d291a134a3b2c5441335b5043cbecffcef0ffcbedffcaecffc9eaffcaecffccecffb6d5f0bbd8f1ceecffd2f0ffd0eeffd1efffcbe7ff6e8488556767576a6b5a6d6e596c6d586b6c5b6e6f5e71735e71735e71735f73755f7375617577617577637779667b7e758d95819aaa8faac199b4cea2b7cdb0c3d8abbfd5b4d5fdb4d6feb4d6ff1f1512a2b8d25f696f24191920150f281e19261c162a20172c21162b1f142c1e153022172f20152d1e133a2d2434261d2d1e132a1c1248392c4e3c2e5f594dceeeffcdefffcaecffc8eaffc4e6ffc4e5ffc5e6ffaac7deb4d2e8cdebffd3f0ffd2efffd4efffc8e4ff637879556767576a6b5a6d6e5a6d6e586b6c5a6d6e5d70715e71735e71735f73755f73755f73756074766276786277796a818678919d89a3b894b3cd9ebdd9aacaeeb3d4fbb4d5fdb4d6ffb4d6ff2e2621b1c7e8404242251b1921130e2a201b2a1d192d1f132b1c0e2a1a0e2d1e1331221730211635261c34251a33241a2c1d122b1d1349392c4c3a2c68665eceefffcceeffc7e8ffbee0ffb7d9f9b2d3eeadcbe292a6b2a3bbcccdebffd3f0ffd4efffd4f0ffc4e1ff627778546666576a6b5a6d6e5a6d6e596c6d5c6f705d70715e71735e71735e71735f72745f737560747662767862767865797c6f88907f9aa98caabf97b7d2a4c4e6aecff6b4d6ffb4d6ffb4d6ff',
};
const CATEYE = 'assets/cat-eye.jpg';
// the face photo itself, cropped around her face; uv = [-z, y, 1] x CATFUV
const CATFTEX = 'assets/cat-face.jpg',
  CATFUV = [
    [1.303781, -0.342591],
    [0.161677, 1.280734],
    [0.437714, 0.000273],
  ];
const CATH = [0.8, 0.42, 0],
  CEYE = [0.985, 0.452, 0.13],
  CNOSE = [1.098, 0.382, 0],
  CATP = { eyeX: 0.99, noseX: 1.1, padX: 1.06 };
// the front of the face along a line, measured on the built shape, so eyes and nose sit on the real surface
const frontX = (a, y, z, t = 0.022) => {
  let m = -9;
  for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i + 1] - y) < t && Math.abs(a[i + 2] - z) < t && a[i] > m) m = a[i];
  return m;
};
let CATFD = null;
function catFace(z, y) {
  const F = CATFACE;
  if (!CATFD) {
    CATFD = new Float32Array(F.nz * F.ny * 3);
    for (let i = 0; i < F.nz * F.ny; i++)
      for (let k = 0; k < 3; k++) CATFD[i * 3 + k] = parseInt(F.s.substr(i * 6 + k * 2, 2), 16) / 255;
  }
  const fx = clamp((-z - F.Z0) / F.st, 0, F.nz - 1.001),
    fy = clamp((y - F.Y0) / F.st, 0, F.ny - 1.001),
    i = Math.floor(fx),
    j = Math.floor(fy),
    a = fx - i,
    b = fy - j,
    o = [0, 0, 0];
  for (const [di, dj, w] of [
    [0, 0, (1 - a) * (1 - b)],
    [1, 0, a * (1 - b)],
    [0, 1, (1 - a) * b],
    [1, 1, a * b],
  ]) {
    const q = ((j + dj) * F.nz + i + di) * 3;
    o[0] += CATFD[q] * w;
    o[1] += CATFD[q + 1] * w;
    o[2] += CATFD[q + 2] * w;
  }
  return new T.Color(o[0], o[1], o[2]);
}
const catShape = () =>
  star(
    blobs(
      [
        [
          [-0.25, -0.08, 0],
          [0.92, 0.4, 0.45],
        ],
        [
          [-0.62, -0.12, 0.22],
          [0.4, 0.32, 0.25],
        ],
        [
          [-0.62, -0.12, -0.22],
          [0.4, 0.32, 0.25],
        ],
        [
          [0.45, 0.04, 0],
          [0.38, 0.37, 0.36],
        ],
        [
          [0.78, 0.47, 0],
          [0.25, 0.22, 0.27],
        ],
        [
          [0.86, 0.36, 0.11],
          [0.19, 0.15, 0.16],
        ],
        [
          [0.86, 0.36, -0.11],
          [0.19, 0.15, 0.16],
        ],
        [
          [0.96, 0.4, 0],
          [0.14, 0.08, 0.085],
        ],
        [
          [1.0, 0.3, 0.05],
          [0.085, 0.07, 0.07],
        ],
        [
          [1.0, 0.3, -0.05],
          [0.085, 0.07, 0.07],
        ],
        [
          [0.95, 0.22, 0],
          [0.08, 0.055, 0.07],
        ],
        [
          [0.72, -0.42, 0.15],
          [0.14, 0.08, 0.09],
        ],
        [
          [0.72, -0.42, -0.15],
          [0.14, 0.08, 0.09],
        ],
      ],
      8,
    ),
    44,
  );
const catPost = (g) => {
  const q = g.attributes.position.array;
  CATP.eyeX = frontX(q, CEYE[1], CEYE[2]);
  CATP.noseX = frontX(q, CNOSE[1], 0);
  CATP.padX = frontX(q, 0.31, 0.07);
  spots(
    g,
    [
      { x: CATP.eyeX, y: CEYE[1], z: CEYE[2], r: 0.07, h: 0.035 },
      { x: CATP.eyeX, y: CEYE[1], z: -CEYE[2], r: 0.07, h: 0.035 },
    ],
    -1,
  );
  const p = g.attributes.position.array;
  for (let i = 1; i < p.length; i += 3) if (p[i] < -0.47) p[i] = -0.47 + (p[i] + 0.47) * 0.3;
  return {};
};
// where the photo of her face is used, and how much
const catFaceW = (p, n) =>
  smooth(0.02, 0.3, n.x) *
  smooth(1.2, 0.8, (p.z / 0.29) ** 2 + ((p.y - 0.42) / 0.27) ** 2) *
  smooth(0.15, 0.2, p.y) *
  smooth(0.61, 0.53, p.y) *
  smooth(0.8, 0.9, p.x);
const catColor = (() => {
  const S = (h) => new T.Color(h),
    BLK = S('#16120f'),
    BK2 = S('#2b2119'),
    ORG = S('#d68434'),
    OR2 = S('#b8661f'),
    TAN = S('#d9a262'),
    WHT = S('#f2ede4'),
    FLK = S('#a7672f');
  const P = [
    [0.32, 0.3, -0.36, 0.2, 1.2],
    [0.18, 0.05, -0.45, 0.22, -0.9],
    [-0.25, 0.3, -0.3, 0.34, 1],
    [-0.15, 0.42, 0.1, 0.34, 1],
    [-0.6, -0.05, -0.42, 0.22, -0.9],
    [-0.45, 0.25, -0.4, 0.14, -0.6],
    [-0.88, 0.15, 0, 0.26, 1],
    [0.25, 0.15, 0.42, 0.24, -1],
    [-0.15, 0, 0.48, 0.22, -0.9],
    [-0.5, 0.18, 0.4, 0.22, 1],
    [-0.7, -0.15, 0.35, 0.2, -0.8],
    [0.05, 0.35, 0.3, 0.16, -0.6],
  ];
  const warp = (p) =>
    0.3 * Math.sin(p.x * 5.1 + Math.sin(p.z * 4.3) * 1.9) * Math.sin(p.z * 4.7 + p.y * 3.7 + Math.sin(p.x * 3) * 1.2) +
    0.15 * Math.sin(p.y * 8 + p.x * 6.1 + p.z * 2) -
    0.05;
  const fl = (p) => Math.sin(p.x * 47 + Math.sin(p.z * 9) * 2) * Math.sin(p.y * 43 + p.z * 5) * Math.sin(p.z * 41 + p.x * 7),
    black = (p, k = 1) => {
      const c = BLK.clone(),
        f = fl(p);
      if (f > 0.8) c.lerp(FLK, 0.25 * k);
      else if (f < -0.6) c.lerp(BK2, 0.7);
      return c;
    };
  const orange = (p) => {
    const c = ORG.clone(),
      st = Math.sin(p.x * 15 + p.z * 7 + Math.sin(p.y * 6) * 2);
    if (st > 0.5) c.lerp(OR2, 0.5 * (st - 0.5) * 2);
    return c.lerp(TAN, 0.15 + 0.15 * Math.sin(p.y * 20 + p.z * 9));
  };
  const sm = smooth;
  return (p, n) => {
    const j = (hash(p.x * 25, p.y * 25, p.z * 25) - 0.5) * 0.02,
      az = Math.abs(p.z);
    let v = warp(p);
    for (const [x, y, z, r, s] of P) {
      const d = ((p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2) / (r * r);
      v += s * Math.exp(-d);
    }
    const c = orange(p).lerp(black(p), sm(-0.06, 0.06, v + j * 2));
    c.lerp(
      orange(p),
      sm(0.38, 0.44, p.x) * sm(0.86, 0.8, p.x) * sm(-0.42, -0.36, p.y) * sm(-0.04, -0.1, p.y) * sm(0.08, 0.14, az),
    );
    c.lerp(
      WHT,
      Math.max(
        sm(0.56, 0.62, p.x + j) * sm(-0.26, -0.32, p.y),
        sm(0.12, 0.32, n.x + j * 3) * sm(0.32, 0.4, p.x) * sm(0.2, 0.12, p.y),
        sm(-0.28, -0.36, p.y + j),
      ),
    );
    // head: black, with the photo of her face blended over the front
    const mh =
      sm(1.5, 1.2, ((p.x - CATH[0]) / 0.36) ** 2 + ((p.y - CATH[1]) / 0.34) ** 2 + (p.z / 0.4) ** 2) * sm(0.1, 0.18, p.y);
    if (mh > 0) {
      c.lerp(black(p, 0.15), mh);
      const w = catFaceW(p, n);
      if (w > 0) c.lerp(catFace(p.z, p.y).multiplyScalar(1.08), w);
    }
    return c;
  };
})();
// how long the fur is: short on the face, none on the eyes and nose, flattened under the collar
const catFurW = (p, n) => {
  let w = 1;
  const fw = catFaceW(p, n);
  w -= fw * 0.8;
  w *= 1 - 0.6 * smooth(0.05, 0, Math.abs((p.x - 0.62) * 0.58 + (p.y - 0.19) * 0.81));
  for (const z of [CEYE[2], -CEYE[2]]) w *= smooth(0.06, 0.1, Math.hypot(p.x - CATP.eyeX, p.y - CEYE[1], p.z - z));
  w *= smooth(0.03, 0.07, Math.hypot(p.x - CATP.noseX, p.y - CNOSE[1], p.z));
  if (p.y < -0.4) w *= 0.6;
  return Math.max(0, w);
};
function catEyeGeo(sgn) {
  const g = new T.SphereGeometry(0.05, 36, 24),
    p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / 0.05,
      y = p.getY(i) / 0.05,
      z = p.getZ(i) / 0.05;
    if (x > 0) uv.setXY(i, 0.5 - sgn * z * 0.6, 0.5 + y * 0.6);
    else uv.setXY(i, 0.5, 0.5);
  }
  g.rotateY(sgn * -0.2);
  return g;
}
// a tapered tube along a curve: whiskers, ear hairs and the tail
function taper(curve, n, r0, r1, rs = 4) {
  const g = new T.TubeGeometry(curve, n, 1, rs),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = Math.floor(i / (rs + 1)) / n,
      q = curve.getPoint(Math.min(1, t)),
      r = r0 + (r1 - r0) * t;
    p.setXYZ(i, q.x + (p.getX(i) - q.x) * r, q.y + (p.getY(i) - q.y) * r, q.z + (p.getZ(i) - q.z) * r);
  }
  g.computeVertexNormals();
  return g;
}
function catDecor(sq) {
  const V = (x, y, z) => new T.Vector3(x, y, z),
    at = (x, y, z) => nearest(sq.rest, x, y, z);
  // eyes: her real eye from the photo, under a clear glossy cornea
  let tex = null;
  try {
    tex = new T.TextureLoader().load(CATEYE);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
  } catch (e) {}
  const eyeMat = new T.MeshPhysicalMaterial({
    map: tex,
    color: C(tex ? '#ffffff' : '#c9952e'),
    roughness: 0.25,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
  });
  const cor = new T.MeshPhysicalMaterial({
    color: C('#ffffff'),
    roughness: 0,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0,
    transparent: true,
    opacity: 0.05,
    depthWrite: false,
  });
  for (const sgn of [1, -1]) {
    const c = V(CATP.eyeX - 0.062, CEYE[1], CEYE[2] * sgn),
      vi = at(CATP.eyeX - 0.035, CEYE[1], CEYE[2] * sgn);
    const e = catEyeGeo(sgn);
    e.translate(c.x, c.y, c.z);
    deco(sq, e, null, null, { vi, abs: true, mat: eyeMat });
    const k = new T.SphereGeometry(0.053, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.42);
    k.rotateZ(-Math.PI / 2);
    k.rotateY(sgn * -0.2);
    k.translate(c.x, c.y, c.z);
    deco(sq, k, null, null, { vi, abs: true, mat: cor });
  }
  // nose leather with its pink lower edge
  const nose = new T.SphereGeometry(1, 24, 16);
  nose.scale(0.028, 0.026, 0.044);
  /** @type {[number, number, number]} */
  const NP = [CATP.noseX - 0.008, CNOSE[1], 0],
    nvi = at(...NP);
  const n1 = nose.clone();
  n1.translate(...NP);
  deco(sq, n1, '#211a18', null, { vi: nvi, abs: true, r: 0.5, cc: 0.4 });
  const n2 = new T.SphereGeometry(1, 16, 12);
  n2.scale(0.02, 0.012, 0.018);
  n2.translate(NP[0] - 0.008, NP[1] - 0.03, 0);
  deco(sq, n2, '#d18b88', null, { vi: nvi, abs: true, r: 0.5, cc: 0.3 });
  // ears: thin open cups, black fur outside and pink skin inside, with a few pale hairs
  const cup = new T.ConeGeometry(0.115, 0.24, 28, 6, true, Math.PI / 2 + 0.28 * Math.PI, 1.44 * Math.PI);
  cup.translate(0, 0.12, 0);
  cup.scale(0.6, 1, 1);
  const outM = new T.MeshPhysicalMaterial({ color: C('#17120f'), roughness: 0.9, side: T.FrontSide }),
    inM = new T.MeshPhysicalMaterial({ color: C('#a97a73'), roughness: 0.7, side: T.BackSide });
  const hairM = new T.MeshStandardMaterial({ color: C('#cdbfb0'), roughness: 0.6 });
  for (const sgn of [1, -1]) {
    const base = V(0.75, 0.6, 0.19 * sgn),
      vi = at(base.x, base.y, base.z),
      m = new T.Matrix4().makeRotationFromEuler(new T.Euler(sgn * -0.28, 0, 0.12)).setPosition(base);
    for (const mat of [outM, inM]) {
      const g = cup.clone().applyMatrix4(m);
      deco(sq, g, null, null, { vi, abs: true, mat });
      if (mat === outM) {
        const cl = [];
        for (let q = 0; q < g.attributes.position.count; q++) cl.push(...C('#1a1512').toArray());
        g.setAttribute('color', new T.Float32BufferAttribute(cl, 3));
        (sq.earFur = sq.earFur || []).push(sq.decor[sq.decor.length - 1].m);
      }
    }
    for (let k = 0; k < 12; k++) {
      const a = (k - 5.5) * 0.06,
        cv = new T.CatmullRomCurve3(
          [V(0.03, 0.02, a * 0.1), V(0.05, 0.08, a * 0.25), V(0.03, 0.11 + k * 0.004, a * 0.4)].map((v) => v.applyMatrix4(m)),
        );
      deco(sq, taper(cv, 8, 0.002, 0.0003, 3), null, null, { vi, abs: true, mat: hairM });
    }
  }
  // whiskers in three rows on each side, fine and tapered, plus brow whiskers
  const wM = new T.MeshStandardMaterial({ color: C('#f7f5f0'), roughness: 0.35 });
  for (const sgn of [1, -1]) {
    const px = CATP.padX - 0.012,
      vi = at(px, 0.31, 0.07 * sgn);
    for (let row = 0; row < 3; row++)
      for (let k = 0; k < 4; k++) {
        const s = V(px - row * 0.012, 0.33 - row * 0.02 + k * 0.004, (0.055 + k * 0.012) * sgn),
          L = 0.34 + ((row + k) % 3) * 0.06,
          up = 0.06 - row * 0.05 - k * 0.01;
        const cv = new T.CatmullRomCurve3([
          s,
          V(s.x + 0.05, s.y + up * 0.3, s.z + sgn * L * 0.35),
          V(s.x + 0.03, s.y + up * 0.6 - 0.02, s.z + sgn * L * 0.7),
          V(s.x - 0.02, s.y + up * 0.5 - 0.07, s.z + sgn * L),
        ]);
        deco(sq, taper(cv, 16, 0.0026, 0.0005), null, null, { vi, abs: true, mat: wM });
      }
    const bx = frontX(sq.rest, 0.53, 0.12) - 0.01,
      bv = at(bx, 0.53, 0.12 * sgn);
    for (let k = 0; k < 3; k++) {
      const s = V(bx, 0.53, (0.1 + k * 0.02) * sgn),
        cv = new T.CatmullRomCurve3([
          s,
          V(s.x + 0.04, s.y + 0.05, s.z + sgn * 0.05),
          V(s.x + 0.03, s.y + 0.09 + k * 0.015, s.z + sgn * 0.13),
        ]);
      deco(sq, taper(cv, 10, 0.002, 0.0004), null, null, { vi: bv, abs: true, mat: wM });
    }
  }
  // black furry tail curled along her right side
  const tail = new T.CatmullRomCurve3([
    V(-1.02, -0.12, 0.04),
    V(-1.12, -0.32, 0.24),
    V(-0.84, -0.45, 0.5),
    V(-0.3, -0.47, 0.6),
    V(0.15, -0.45, 0.52),
  ]);
  const tg = taper(tail, 48, 0.075, 0.045, 14),
    tvi = at(-1.0, -0.12, 0.04);
  const tc = [];
  {
    const pp = tg.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const t = Math.floor(i / 15) / 48,
        o = Math.sin(t * 19) > 0.75 && t < 0.5;
      tc.push(...(o ? C('#8a5a2c') : C('#16120f')).toArray());
    }
  }
  tg.setAttribute('color', new T.Float32BufferAttribute(tc, 3));
  const tm = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.9 });
  deco(sq, tg, null, null, { vi: tvi, abs: true, mat: tm });
  const tip = new T.SphereGeometry(0.045, 14, 10);
  tip.translate(0.15, -0.45, 0.52);
  deco(sq, tip, null, null, { vi: tvi, abs: true, mat: tm });
  tip.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      new Array(tip.attributes.position.count).fill(0).flatMap(() => C('#16120f').toArray()),
      3,
    ),
  );
  sq.furTargets = [sq.decor[sq.decor.length - 2].m];
  // collar sitting on the fur, light-blue buckle and pink bell
  const a = V(0.58, 0.81, 0).normalize(),
    c0 = V(0.62, 0.19, 0),
    ds = [];
  for (let i = 0; i < sq.N; i++) {
    const v = V(sq.rest[i * 3], sq.rest[i * 3 + 1], sq.rest[i * 3 + 2]).sub(c0),
      t = v.dot(a);
    if (Math.abs(t) < 0.025) ds.push(v.addScaledVector(a, -t).length());
  }
  ds.sort((x, y) => x - y);
  const rN = ds[Math.floor(ds.length * 0.2)] || 0.3,
    f = V(a.y, -a.x, 0);
  const col = new T.TorusGeometry(rN + 0.022, 0.018, 10, 72);
  col.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 0, 1), a)));
  col.translate(c0.x, c0.y, c0.z);
  const fv = at(c0.x + f.x * rN, c0.y + f.y * rN, 0);
  deco(sq, col, '#1f3ea6', null, { vi: fv, abs: true, r: 0.6, cc: 0.1 });
  const bk = new T.BoxGeometry(0.03, 0.07, 0.06),
    bp = c0
      .clone()
      .addScaledVector(f, (rN + 0.04) * Math.cos(0.7))
      .add(V(0, 0, (rN + 0.04) * Math.sin(0.7)));
  bk.lookAt(V(f.x * Math.cos(0.7), f.y * Math.cos(0.7), Math.sin(0.7)));
  bk.translate(bp.x, bp.y, bp.z);
  deco(sq, bk, '#62c6ef', null, { vi: fv, abs: true, r: 0.3, cc: 0.6 });
  const bell = new T.SphereGeometry(0.042, 18, 12),
    bl = c0
      .clone()
      .addScaledVector(f, rN + 0.065)
      .addScaledVector(a, -0.07);
  bell.translate(bl.x, bl.y, bl.z);
  deco(sq, bell, '#e0439a', null, { vi: fv, abs: true, r: 0.18, cc: 1 });
  const ring = new T.TorusGeometry(0.018, 0.005, 6, 16);
  ring.rotateY(Math.PI / 2);
  const rg = c0
    .clone()
    .addScaledVector(f, rN + 0.05)
    .addScaledVector(a, -0.03);
  ring.translate(rg.x, rg.y, rg.z);
  deco(sq, ring, '#c9ccd2', null, { vi: fv, abs: true, r: 0.2, cc: 1 });
}

export { CATFTEX, CATFUV, catColor, catDecor, catFaceW, catFurW, catPost, catShape };
