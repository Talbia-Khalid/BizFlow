
"use client";

import Button from "@/components/ui/Button";
import GlassCard from "@/components/ui/GlassCard";
import Badge from "@/components/ui/Badge";
import {
  ShoppingBag,
  Plus,
  Download,
  Settings,
  CheckCircle2,
} from "lucide-react";

export default function ComponentPreview() {
  return (
    <main
      style={{
        minHeight: "100vh",
        padding: "45px 7%",
      }}
    >
      <div className="fade-in" style={{ marginBottom: 35 }}>
        <p
          style={{
            color: "#7775e8",
            fontWeight: 700,
            fontSize: 13,
            letterSpacing: 2,
          }}
        >
          BIZFLOW DESIGN SYSTEM
        </p>

        <h1 style={{ fontSize: "clamp(28px, 5vw, 42px)" }}>
          Component <span className="gradient-text">Showcase</span>
        </h1>

        <p style={{ color: "#8587a3", marginTop: 8 }}>
          Premium, reusable and beautifully animated UI components.
        </p>
      </div>

      <GlassCard className="preview-section" hover={false}>
        <h2>Buttons</h2>

        <div className="preview-items">
          <Button>Primary Button</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Delete</Button>
        </div>

        <div className="preview-items">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <Button icon={Plus}>Add Product</Button>
          <Button icon={Download} variant="secondary">
            Download
          </Button>
        </div>
      </GlassCard>

      <GlassCard className="preview-section" hover={false}>
        <h2>Status Badges</h2>

        <div className="preview-items">
          <Badge variant="success" dot>Active</Badge>
          <Badge variant="warning" dot>Pending</Badge>
          <Badge variant="danger" dot>Cancelled</Badge>
          <Badge variant="info">Processing</Badge>
          <Badge variant="purple">Premium</Badge>
          <Badge>Default</Badge>
        </div>
      </GlassCard>

      <GlassCard className="preview-section" hover={false}>
        <h2>Glass Card</h2>

        <div className="preview-items">
          <GlassCard className="mini-preview" delay={0.1}>
            <ShoppingBag size={25} color="#7775e8" />
            <h3>Products</h3>
            <p>Manage your inventory.</p>
          </GlassCard>

          <GlassCard className="mini-preview" delay={0.2}>
            <CheckCircle2 size={25} color="#42b99a" />
            <h3>Orders</h3>
            <p>Track business orders.</p>
          </GlassCard>

          <GlassCard className="mini-preview" delay={0.3}>
            <Settings size={25} color="#8c83df" />
            <h3>Settings</h3>
            <p>Manage preferences.</p>
          </GlassCard>
        </div>
      </GlassCard>
    </main>
  );
}