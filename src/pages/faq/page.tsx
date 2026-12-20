import EditorialHero from '../../components/feature/EditorialHero';

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../components/feature/Header';
import Footer from '../../components/feature/Footer';
import { siteContent } from '../../content/site';
import { FAQ_CATEGORIES, buildFaqItems, type FaqItem } from '../../content/faq';
import { useFirstOrderOffer, useShippingMethods } from '../../lib/shippingMethods';

export default function FAQPage() {
  const [activeCategory, setActiveCategory] = useState('all');
  const [openItems, setOpenItems] = useState<{ [key: string]: boolean }>({});
  const [searchTerm, setSearchTerm] = useState('');
  // 配送方式與運費比照 LUCISSI，以 site_settings 為準（與購物車相同來源），讀取前先顯示程式預設值
  const shipping = useShippingMethods(true);
  const firstOrderOffer = useFirstOrderOffer();

  const categories = FAQ_CATEGORIES;

  const faqItems: FaqItem[] = buildFaqItems(shipping, firstOrderOffer);

  const toggleItem = (itemId: string) => {
    setOpenItems(prev => ({
      ...prev,
      [itemId]: !prev[itemId]
    }));
  };

  const filteredItems = faqItems.filter(item => {
    const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
    const matchesSearch = item.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.answer.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="flow-root min-h-screen bg-ivory" style={{ fontFamily: "Noto Sans TC, sans-serif" }}>
      <Header />
      
      <EditorialHero
        className="mt-24"
        image="/images/lucissi-v5/faq-hero.webp"
        alt="備有筆記與耳機的日常客服工作桌"
        eyebrow="LUCISSI CARE · HERE TO HELP"
        title="常見問題"
        description="快速找到您需要的答案，我們整理了最常見的問題與解答"
      >
        <div className="relative mt-7">
          <input
            type="text"
            aria-label="搜尋常見問題"
            placeholder="搜尋問題關鍵字..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full border border-brand/20 bg-white px-5 py-4 pr-12 text-base text-gray-900 focus:outline-hidden focus:ring-2 focus:ring-[#5B3D48]/30"
          />
          <i className="ri-search-line absolute right-5 top-1/2 -translate-y-1/2 text-gray-400"></i>
        </div>
      </EditorialHero>

      <main className="pb-16">
        <div className="max-w-6xl mx-auto px-4">
          {/* Category Filter */}
          <div className="bg-white shadow-lg mt-8 relative z-10 mb-12 overflow-hidden">
            <div className="p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">問題分類</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
                {categories.map((category) => (
                  <button
                    key={category.id}
                    onClick={() => setActiveCategory(category.id)}
                    className={`p-4 text-center transition-all duration-200 ${
                      activeCategory === category.id
                        ? 'bg-brand text-white'
                        : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <i className={`${category.icon} text-2xl mb-2 block`}></i>
                    <span className="text-sm font-medium">{category.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* FAQ Items */}
          <div className="space-y-4">
            {filteredItems.length > 0 ? (
              filteredItems.map((item) => (
                <div key={item.id} className="bg-white border border-gray-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-expanded={Boolean(openItems[item.id])}
                    aria-controls={`faq-answer-${item.id}`}
                    className="w-full px-6 py-5 text-left hover:bg-gray-50 transition-colors flex items-center justify-between"
                  >
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-blush text-brand flex items-center justify-center mr-4 font-bold text-sm">
                        Q
                      </div>
                      <h3 className="text-lg font-semibold text-gray-900">{item.question}</h3>
                    </div>
                    <i className={`ri-arrow-down-s-line text-xl text-gray-500 transition-transform ${
                      openItems[item.id] ? 'rotate-180' : ''
                    }`}></i>
                  </button>
                  
                  {/* 收合時以 hidden 隱藏，答案仍在頁面原始內容中，搜尋引擎讀得到 */}
                  <div
                    id={`faq-answer-${item.id}`}
                    hidden={!openItems[item.id]}
                    className="px-6 py-6 border-t border-gray-200 bg-gray-50"
                  >
                      <div className="flex items-start">
                        <div className="w-8 h-8 bg-green-100 text-green-600 flex items-center justify-center mr-4 font-bold text-sm shrink-0">
                          A
                        </div>
                        <div className="text-gray-700 leading-relaxed">{item.answer}</div>
                      </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <i className="ri-search-line text-6xl text-gray-300 mb-4"></i>
                <h3 className="text-xl font-semibold text-gray-500 mb-2">找不到相關問題</h3>
                <p className="text-gray-500">請嘗試其他關鍵字或聯絡客服獲得協助</p>
              </div>
            )}
          </div>

          {/* Contact Section */}
          <div className="mt-16 bg-gray-50 p-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">找不到答案？</h2>
              <p className="text-gray-600">我們的客服團隊隨時為您提供專業協助</p>
            </div>
            
            <div className="mx-auto max-w-2xl bg-white p-6 text-center">
              <i className="ri-mail-line text-3xl text-brand mb-4" aria-hidden="true"></i>
              <h3 className="font-semibold text-gray-900 mb-2">來信詢問</h3>
              <p className="text-gray-600 text-sm mb-5">{siteContent.supportContact}</p>
              <Link to="/customer-service" className="inline-block bg-brand text-white px-5 py-3 hover:bg-brand transition-colors text-sm">
                前往客服中心
              </Link>
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
}
