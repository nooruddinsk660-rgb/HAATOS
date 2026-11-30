import { Route } from 'react-router-dom';
import Home from './Home'; import Discover from './Discover'; import VendorPublic from './VendorPublic'; import MarketMap from './MarketMap'; import Culture from './Culture'; import ExperienceDetail from './ExperienceDetail'; import Artisan from './Artisan';
import ReportProblem, { ReportChooser } from './ReportProblem'; import { Track, BookingStatus } from './Track'; import { Notices } from './Notices'; import StallPublic from './StallPublic';
export const publicRoutes = <>
  <Route index element={<Home />} /><Route path="discover" element={<Discover />} /><Route path="discover/vendors/:id" element={<VendorPublic />} /><Route path="market-map" element={<MarketMap />} />
  <Route path="culture" element={<Culture />} /><Route path="culture/artisans/:id" element={<Artisan />} /><Route path="culture/:id" element={<ExperienceDetail />} />
  <Route path="report" element={<ReportChooser />} /><Route path="report/:facilityId" element={<ReportProblem />} /><Route path="track" element={<Track />} /><Route path="track/:tracking" element={<Track />} /><Route path="booking/:id" element={<BookingStatus />} />
  <Route path="notices" element={<Notices />} /><Route path="stall/:id" element={<StallPublic />} />
</>;
