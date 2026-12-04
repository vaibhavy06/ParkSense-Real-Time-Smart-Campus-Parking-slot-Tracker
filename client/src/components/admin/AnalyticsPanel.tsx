'use client';

import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../utils/api';
import OccupancyChart from './OccupancyChart';
import PeakHeatmap from './PeakHeatmap';
import WeeklyTrendChart from './WeeklyTrendChart';
import ZoneUtilizationChart from './ZoneUtilizationChart';

export default function AnalyticsPanel() {
  const [occupancyData, setOccupancyData] = useState([]);
  const [peakData, setPeakData] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [zoneData, setZoneData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const [occ, peak, trend, zones] = await Promise.all([
          apiFetch('/analytics/occupancy'),
          apiFetch('/analytics/peak'),
          apiFetch('/analytics/trends'),
          apiFetch('/analytics/zones')
        ]);
        
        setOccupancyData(occ);
        setPeakData(peak);
        setTrendData(trend);
        setZoneData(zones);
      } catch (err) {
        console.error('Failed to load analytics', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 border border-glass-border/30 rounded-3xl bg-bg-surface/30">
        <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div className="flex flex-col space-y-6">
        <OccupancyChart data={occupancyData} />
        <PeakHeatmap data={peakData} />
      </div>
      <div className="flex flex-col space-y-6">
        <WeeklyTrendChart data={trendData} />
        <ZoneUtilizationChart data={zoneData} />
      </div>
    </div>
  );
}
