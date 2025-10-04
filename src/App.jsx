import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

function App() {
  const [hastalar, setHastalar] = useState([]);
  const [orderlar, setOrderlar] = useState([]);
  const [secilenHasta, setSecilenHasta] = useState(null);
  const [kullaniciRolu, setKullaniciRolu] = useState('hemşire');
  const [yeniHastaModalAcik, setYeniHastaModalAcik] = useState(false);
  const [yeniOrderModalAcik, setYeniOrderModalAcik] = useState(false);
  const [yukleniyor, setYukleniyor] = useState(true);

  const [yeniHasta, setYeniHasta] = useState({
    ad_soyad: '',
    oda_no: '',
    doktor_adi: ''
  });

  const [yeniOrder, setYeniOrder] = useState({
    ilaclar: '',
    serum: '',
    kontroller: '',
    notlar: ''
  });

  useEffect(() => {
    hastalariYukle();
    orderlariYukle();
  }, []);

  const hastalariYukle = async () => {
    setYukleniyor(true);
    const { data, error } = await supabase
      .from('hastalar')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setHastalar(data);
    }
    setYukleniyor(false);
  };

  const orderlariYukle = async () => {
    const { data, error } = await supabase
      .from('orderlar')
      .select('*')
      .order('olusturma_tarihi', { ascending: false });

    if (!error && data) {
      setOrderlar(data);
    }
  };

  const hastaEkle = async (e) => {
    e.preventDefault();
    const { error } = await supabase
      .from('hastalar')
      .insert([yeniHasta]);

    if (!error) {
      setYeniHastaModalAcik(false);
      setYeniHasta({ ad_soyad: '', oda_no: '', doktor_adi: '' });
      hastalariYukle();
    }
  };

  const orderEkle = async (e) => {
    e.preventDefault();
    const { error } = await supabase
      .from('orderlar')
      .insert([{
        hasta_id: secilenHasta.id,
        ...yeniOrder
      }]);

    if (!error) {
      setYeniOrderModalAcik(false);
      setYeniOrder({ ilaclar: '', serum: '', kontroller: '', notlar: '' });
      orderlariYukle();
    }
  };

  const gorevTamamla = async (orderId, gorevAdi) => {
    const order = orderlar.find(o => o.id === orderId);
    if (!order) return;

    const yeniTamamlananlar = [...(order.tamamlanan_gorevler || []), gorevAdi];

    const { error } = await supabase
      .from('orderlar')
      .update({
        tamamlanan_gorevler: yeniTamamlananlar,
        updated_at: new Date().toISOString()
      })
      .eq('id', orderId);

    if (!error) {
      orderlariYukle();
    }
  };

  const gorevIptalEt = async (orderId, gorevAdi) => {
    const order = orderlar.find(o => o.id === orderId);
    if (!order) return;

    const yeniTamamlananlar = (order.tamamlanan_gorevler || []).filter(g => g !== gorevAdi);

    const { error } = await supabase
      .from('orderlar')
      .update({
        tamamlanan_gorevler: yeniTamamlananlar,
        updated_at: new Date().toISOString()
      })
      .eq('id', orderId);

    if (!error) {
      orderlariYukle();
    }
  };

  const hastaninOrderlari = secilenHasta
    ? orderlar.filter(o => o.hasta_id === secilenHasta.id)
    : [];

  const HastaCard = ({ hasta }) => {
    const hastaOrderlari = orderlar.filter(o => o.hasta_id === hasta.id && o.aktif);
    const toplamGorev = hastaOrderlari.reduce((acc, order) => {
      let gorevSayisi = 0;
      if (order.ilaclar) gorevSayisi++;
      if (order.serum) gorevSayisi++;
      if (order.kontroller) gorevSayisi++;
      return acc + gorevSayisi;
    }, 0);

    const tamamlananGorev = hastaOrderlari.reduce((acc, order) => {
      return acc + (order.tamamlanan_gorevler?.length || 0);
    }, 0);

    return (
      <div
        onClick={() => setSecilenHasta(hasta)}
        className="bg-white rounded-lg shadow-md p-6 cursor-pointer hover:shadow-lg transition-shadow border-l-4 border-blue-500"
      >
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-xl font-bold text-gray-800">{hasta.ad_soyad}</h3>
          <span className="bg-blue-100 text-blue-800 text-sm font-medium px-3 py-1 rounded-full">
            Oda {hasta.oda_no}
          </span>
        </div>
        <p className="text-gray-600 mb-2">Dr. {hasta.doktor_adi}</p>
        {hastaOrderlari.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">Aktif Order'lar:</span>
              <span className="font-semibold text-blue-600">{hastaOrderlari.length}</span>
            </div>
            <div className="flex justify-between items-center text-sm mt-1">
              <span className="text-gray-600">Görevler:</span>
              <span className="font-semibold text-green-600">{tamamlananGorev}/{toplamGorev}</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  const OrderCard = ({ order }) => {
    const tamamlananGorevler = order.tamamlanan_gorevler || [];

    const GorevItem = ({ baslik, icerik, gorevId }) => {
      if (!icerik) return null;
      const tamamlandi = tamamlananGorevler.includes(gorevId);

      return (
        <div className={`mb-4 p-4 rounded-lg ${tamamlandi ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'} border`}>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h4 className={`font-semibold mb-2 ${tamamlandi ? 'text-green-800 line-through' : 'text-gray-800'}`}>
                {baslik}
              </h4>
              <p className={`text-sm whitespace-pre-line ${tamamlandi ? 'text-green-700 line-through' : 'text-gray-700'}`}>
                {icerik}
              </p>
            </div>
            {kullaniciRolu === 'hemşire' && (
              <button
                onClick={() => tamamlandi ? gorevIptalEt(order.id, gorevId) : gorevTamamla(order.id, gorevId)}
                className={`ml-4 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  tamamlandi
                    ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {tamamlandi ? 'İptal Et' : 'Tamamla'}
              </button>
            )}
          </div>
        </div>
      );
    };

    return (
      <div className="bg-white rounded-lg shadow-md p-6 mb-4">
        <div className="flex justify-between items-start mb-4 pb-4 border-b border-gray-200">
          <div>
            <p className="text-sm text-gray-500">Order Tarihi</p>
            <p className="text-lg font-semibold text-gray-800">
              {new Date(order.olusturma_tarihi).toLocaleString('tr-TR')}
            </p>
          </div>
          <span className="bg-green-100 text-green-800 text-sm font-medium px-3 py-1 rounded-full">
            Aktif
          </span>
        </div>

        <GorevItem baslik="İlaçlar" icerik={order.ilaclar} gorevId="ilaclar" />
        <GorevItem baslik="Serum" icerik={order.serum} gorevId="serum" />
        <GorevItem baslik="Kontroller" icerik={order.kontroller} gorevId="kontroller" />

        {order.notlar && (
          <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <h4 className="font-semibold text-yellow-900 mb-2">Önemli Notlar</h4>
            <p className="text-sm text-yellow-800 whitespace-pre-line">{order.notlar}</p>
          </div>
        )}
      </div>
    );
  };

  if (yukleniyor) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-xl font-semibold text-gray-600">Yükleniyor...</div>
      </div>
    );
  }

  if (secilenHasta) {
    return (
      <div className="min-h-screen bg-gray-100">
        <header className="bg-white shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <button
                onClick={() => setSecilenHasta(null)}
                className="text-blue-600 hover:text-blue-800 font-medium flex items-center"
              >
                <span className="mr-2">←</span> Hasta Listesine Dön
              </button>
              <div className="flex items-center space-x-4">
                <select
                  value={kullaniciRolu}
                  onChange={(e) => setKullaniciRolu(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="hemşire">Hemşire</option>
                  <option value="doktor">Doktor</option>
                </select>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">{secilenHasta.ad_soyad}</h1>
                <div className="flex space-x-6 text-gray-600">
                  <span>Oda: {secilenHasta.oda_no}</span>
                  <span>Doktor: {secilenHasta.doktor_adi}</span>
                </div>
              </div>
              {kullaniciRolu === 'doktor' && (
                <button
                  onClick={() => setYeniOrderModalAcik(true)}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium transition-colors"
                >
                  + Yeni Order Oluştur
                </button>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Order'lar</h2>
            {hastaninOrderlari.length === 0 ? (
              <div className="bg-white rounded-lg shadow-md p-12 text-center">
                <p className="text-gray-500 text-lg">Henüz order bulunmuyor</p>
              </div>
            ) : (
              hastaninOrderlari.map(order => (
                <OrderCard key={order.id} order={order} />
              ))
            )}
          </div>
        </main>

        {yeniOrderModalAcik && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Yeni Order Oluştur</h2>
              <form onSubmit={orderEkle}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      İlaçlar (İlaç adı, doz, saatler)
                    </label>
                    <textarea
                      value={yeniOrder.ilaclar}
                      onChange={(e) => setYeniOrder({...yeniOrder, ilaclar: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows="3"
                      placeholder="Örn: Parol 500mg, sabah 8:00, akşam 20:00"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Serum (Tür, miktar, süre)
                    </label>
                    <textarea
                      value={yeniOrder.serum}
                      onChange={(e) => setYeniOrder({...yeniOrder, serum: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows="3"
                      placeholder="Örn: 100ml İzosel, 4 saatte bitecek şekilde"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Kontroller (Vital bulgular, sıklık)
                    </label>
                    <textarea
                      value={yeniOrder.kontroller}
                      onChange={(e) => setYeniOrder({...yeniOrder, kontroller: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows="3"
                      placeholder="Örn: Her 4 saatte tansiyon, ateş, nabız kontrolü"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Ek Notlar ve Uyarılar
                    </label>
                    <textarea
                      value={yeniOrder.notlar}
                      onChange={(e) => setYeniOrder({...yeniOrder, notlar: e.target.value})}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows="4"
                      placeholder="Önemli notlar, uyarılar veya özel talimatlar"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-4 mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      setYeniOrderModalAcik(false);
                      setYeniOrder({ ilaclar: '', serum: '', kontroller: '', notlar: '' });
                    }}
                    className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
                  >
                    Kaydet
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Hastane Order Yönetim Sistemi</h1>
              <p className="text-gray-600 mt-1">Hasta bakım talimatlarını kolayca yönetin</p>
            </div>
            <div className="flex items-center space-x-4">
              <select
                value={kullaniciRolu}
                onChange={(e) => setKullaniciRolu(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="hemşire">Hemşire</option>
                <option value="doktor">Doktor</option>
              </select>
              {kullaniciRolu === 'doktor' && (
                <button
                  onClick={() => setYeniHastaModalAcik(true)}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium transition-colors"
                >
                  + Yeni Hasta Ekle
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Hastalar</h2>
          <p className="text-gray-600">Bir hastayı seçerek detaylarını ve order'larını görüntüleyin</p>
        </div>

        {hastalar.length === 0 ? (
          <div className="bg-white rounded-lg shadow-md p-12 text-center">
            <p className="text-gray-500 text-lg">Henüz hasta bulunmuyor</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {hastalar.map(hasta => (
              <HastaCard key={hasta.id} hasta={hasta} />
            ))}
          </div>
        )}
      </main>

      {yeniHastaModalAcik && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Yeni Hasta Ekle</h2>
            <form onSubmit={hastaEkle}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Ad Soyad
                  </label>
                  <input
                    type="text"
                    required
                    value={yeniHasta.ad_soyad}
                    onChange={(e) => setYeniHasta({...yeniHasta, ad_soyad: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Hastanın adı soyadı"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Oda Numarası
                  </label>
                  <input
                    type="text"
                    required
                    value={yeniHasta.oda_no}
                    onChange={(e) => setYeniHasta({...yeniHasta, oda_no: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Örn: 101"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Sorumlu Doktor
                  </label>
                  <input
                    type="text"
                    required
                    value={yeniHasta.doktor_adi}
                    onChange={(e) => setYeniHasta({...yeniHasta, doktor_adi: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Dr. Adı Soyadı"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-4 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setYeniHastaModalAcik(false);
                    setYeniHasta({ ad_soyad: '', oda_no: '', doktor_adi: '' });
                  }}
                  className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
                >
                  Ekle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
