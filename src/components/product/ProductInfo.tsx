import { Star, CreditCard, Tag, Zap } from "lucide-react";

const ProductInfo = () => (
  <div className="product-information bg-background">
    <div className="product-promotion">
      <div className="product-promotion-offer">
      <div className="product-promotion-labels">
        <span><Zap aria-hidden="true" />PAGUE 1 <br />LEVE 2</span>
        <span><Zap aria-hidden="true" />PROMOÇÃO <br />RELÂMPAGO</span>
      </div>
      <div className="product-promotion-price">
        <strong>R$ 124,70</strong>
        <del>R$ 149,90</del>
        <span className="product-discount">-17%</span>
      </div>
      </div>
      <div className="product-promotion-deadline">
        <span>PROMOÇÃO VÁLIDA ATÉ:</span>
        <strong>DIA 15/01</strong>
      </div>
    </div>
    <div className="product-installments">
      <CreditCard aria-hidden="true" />
      <span>6x de <strong>R$ 20,78</strong> sem juros no cartão</span>
    </div>
    <div className="product-summary">
      <div className="product-offer-tag">
        <Tag aria-hidden="true" />Pague 1 Leve 2
      </div>
    <h1 className="product-title">
      [PAGUE 1 LEVE 2] Armário HomeFlex de Aço Multifuncional — Organizador Resistente para Cozinha, Banheiro e Lavanderia
    </h1>
    <div className="product-rating flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <Star className="h-4 w-4 review-star" />
      <span className="font-semibold text-foreground">4.8</span>
      <span>(327)</span><span>•</span><span>5.821 vendidos</span>
    </div>
    <p className="product-recent-sales">1.4K+ pessoas compraram nos últimos 3 dias</p>
    </div>
  </div>
);

export default ProductInfo;